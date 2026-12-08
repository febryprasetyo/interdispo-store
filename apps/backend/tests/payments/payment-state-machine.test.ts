import { shouldApplyTransition } from "../../src/lib/providers/midtrans/payment-state-machine"
import { getChannelExpiryMinutes, isChannelEnabled } from "../../src/lib/providers/midtrans"
import { DEFAULT_PAYMENT_SETTINGS } from "../../src/lib/cms/unification-defaults"

const STATES = ["pending", "settlement", "cancel", "expire", "deny", "refunded"] as const
type S = (typeof STATES)[number]

/** Expected outcome for every (current -> next) pair, settled_at recorded. */
const ALLOWED: Record<S, S[]> = {
  pending: ["pending", "settlement", "cancel", "expire", "deny", "refunded"],
  settlement: ["refunded"],
  cancel: ["settlement"],
  expire: ["settlement"],
  deny: ["settlement"],
  refunded: [],
}

describe("payment state machine — full transition matrix", () => {
  const settledAt = new Date("2026-12-08T03:00:00Z")
  for (const current of STATES) {
    for (const next of STATES) {
      const expected = ALLOWED[current].includes(next)
      test(`${current} -> ${next}: ${expected ? "apply" : "ignore"}`, () => {
        expect(shouldApplyTransition(current, next, settledAt)).toBe(expected)
      })
    }
  }

  test("settlement -> settlement is re-applied only when settled_at was never recorded", () => {
    expect(shouldApplyTransition("settlement", "settlement", null)).toBe(true)
    expect(shouldApplyTransition("settlement", "settlement", settledAt)).toBe(false)
  })

  test("nothing ever moves back to pending", () => {
    for (const current of STATES.filter((s) => s !== "pending")) {
      expect(shouldApplyTransition(current, "pending", null)).toBe(false)
    }
  })

  test("a paid attempt can never become unpaid (protects stock & paid orders)", () => {
    for (const next of ["cancel", "expire", "deny"]) {
      expect(shouldApplyTransition("settlement", next, settledAt)).toBe(false)
      expect(shouldApplyTransition("settlement", next, null)).toBe(false)
    }
  })

  test("unknown current state is never transitioned", () => {
    expect(shouldApplyTransition("authorize", "settlement", null)).toBe(false)
  })
})

describe("payment expiry per channel (PRD FR-04: QRIS/E-Wallet 15 mnt, VA 2 jam)", () => {
  test("defaults match the PRD", () => {
    expect(getChannelExpiryMinutes("qris", DEFAULT_PAYMENT_SETTINGS)).toBe(15)
    expect(getChannelExpiryMinutes("gopay", DEFAULT_PAYMENT_SETTINGS)).toBe(15)
    expect(getChannelExpiryMinutes("shopeepay", DEFAULT_PAYMENT_SETTINGS)).toBe(15)
    for (const va of ["va_bca", "va_mandiri", "va_bni", "va_bri", "va_permata"] as const) {
      expect(getChannelExpiryMinutes(va, DEFAULT_PAYMENT_SETTINGS)).toBe(120)
    }
  })

  test("promo mode is configuration: VA 30 minutes when Admin sets vaExpiryMinutes=30", () => {
    const promo = { ...DEFAULT_PAYMENT_SETTINGS, vaExpiryMinutes: 30 }
    expect(getChannelExpiryMinutes("va_bca", promo)).toBe(30)
    expect(getChannelExpiryMinutes("qris", promo)).toBe(15)
  })

  test("isChannelEnabled follows payment settings", () => {
    const disabledQris = {
      ...DEFAULT_PAYMENT_SETTINGS,
      channels: DEFAULT_PAYMENT_SETTINGS.channels.map((c) =>
        c.id === "qris" ? { ...c, enabled: false } : c
      ),
    }
    expect(isChannelEnabled("qris", disabledQris)).toBe(false)
    expect(isChannelEnabled("qris", DEFAULT_PAYMENT_SETTINGS)).toBe(
      DEFAULT_PAYMENT_SETTINGS.channels.some((c) => c.id === "qris" && c.enabled)
    )
    expect(isChannelEnabled("va_other" as never, { ...DEFAULT_PAYMENT_SETTINGS, channels: [] })).toBe(false)
  })
})
