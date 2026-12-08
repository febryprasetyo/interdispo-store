const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({ query: mockQuery }),
}))

jest.mock("../../src/lib/cms/unification-store", () => {
  const { DEFAULT_PAYMENT_SETTINGS } = jest.requireActual("../../src/lib/cms/unification-defaults")
  return { getPaymentSettingsConfig: async () => DEFAULT_PAYMENT_SETTINGS }
})

const mockCharge = jest.fn()
jest.mock("../../src/lib/providers/midtrans", () => {
  const actual = jest.requireActual("../../src/lib/providers/midtrans")
  return {
    ...actual,
    getPaymentGatewayProvider: () => ({ mode: "mock", charge: mockCharge }),
  }
})

const mockCancelAtGateway = jest.fn()
jest.mock("../../src/lib/payments/attempt-cancellation", () => ({
  cancelPendingAttemptsAtGateway: (...args: unknown[]) => mockCancelAtGateway(...args),
}))

import { chargeGuestOrder, hashGuestToken } from "../../src/lib/payments/guest-order-service"
import { GuestOrderError } from "../../src/lib/payments/guest-order-error"

const TOKEN = "a".repeat(48)

function routeQueries(opts: { leaseBusy?: boolean } = {}) {
  mockQuery.mockImplementation(async (sql: string) => {
    if (sql.includes("SET charge_lease_until = NOW()")) {
      return { rows: opts.leaseBusy ? [] : [{ order_id: "ord_1" }] }
    }
    if (sql.includes("SET charge_lease_until = NULL")) return { rows: [] }
    if (sql.includes("FROM interdispo_order_meta m")) {
      return {
        rows: [
          {
            order_id: "ord_1",
            display_id: "IDP-20261208-0001",
            guest_token_hash: hashGuestToken(TOKEN),
            customer_contact: "081200000000",
            payment_status: "pending",
            payment_mode: "mock",
            shipping_mode: "mock",
            meta_expires_at: null,
            order_created_at: new Date(),
            order_status: "pending",
            customer_id: null,
            email: "qa@example.com",
            shipping_address_id: null,
            order_metadata: { gross_amount: 150000 },
          },
        ],
      }
    }
    if (sql.includes("MAX(attempt_no)")) return { rows: [{ max_no: 1 }] }
    if (sql.includes("INSERT INTO interdispo_payment_attempts")) {
      return {
        rows: [
          {
            id: "pa_2",
            order_id: "ord_1",
            display_id: "IDP-20261208-0001",
            attempt_no: 2,
            midtrans_order_id: "IDP-20261208-0001-2",
            channel: "qris",
            provider_mode: "mock",
            transaction_id: "trx_2",
            payment_type: "qris",
            transaction_status: "pending",
            gross_amount: "150000",
            instructions: { channel: "qris" },
            raw_response: {},
            expires_at: new Date(),
            settled_at: null,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
      }
    }
    return { rows: [] }
  })
}

describe("chargeGuestOrder — Ganti Metode Pembayaran (PRD FR-04)", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    routeQueries()
    mockCharge.mockResolvedValue({
      transaction_id: "trx_2",
      payment_type: "qris",
      instruction: { channel: "qris" },
      raw_response: {},
      expires_at: new Date().toISOString(),
    })
  })

  test("cancels the previous attempt at the gateway before issuing the new charge", async () => {
    mockCancelAtGateway.mockResolvedValue(undefined)

    const res = await chargeGuestOrder({ displayId: "IDP-20261208-0001", channel: "qris", token: TOKEN })

    expect(res.attempt.midtrans_order_id).toBe("IDP-20261208-0001-2")
    // Deterministic gateway id: <display_id>-<attempt_no>, next attempt after MAX(attempt_no)=1
    expect(mockCharge).toHaveBeenCalledWith(
      expect.objectContaining({ midtransOrderId: "IDP-20261208-0001-2", attemptNo: 2, orderId: "ord_1" })
    )
    expect(mockCancelAtGateway).toHaveBeenCalledWith("ord_1")
    expect(mockCancelAtGateway.mock.invocationCallOrder[0]).toBeLessThan(mockCharge.mock.invocationCallOrder[0])
    // The old local-only "UPDATE ... SET transaction_status = 'cancel'" is gone from this flow.
    expect(
      mockQuery.mock.calls.some(([sql]) => String(sql).includes("UPDATE interdispo_payment_attempts"))
    ).toBe(false)
  })

  test("issues no new charge when the previous attempt cannot be cancelled", async () => {
    mockCancelAtGateway.mockRejectedValue(new GuestOrderError(502, "PAYMENT_CANCEL_FAILED", "x"))

    await expect(
      chargeGuestOrder({ displayId: "IDP-20261208-0001", channel: "qris", token: TOKEN })
    ).rejects.toMatchObject({ status: 502, code: "PAYMENT_CANCEL_FAILED" })
    expect(mockCharge).not.toHaveBeenCalled()
    // The charge lease is released even when the flow fails.
    expect(mockQuery.mock.calls.some(([sql]) => String(sql).includes("SET charge_lease_until = NULL"))).toBe(true)
  })

  test("issues no new charge when the previous attempt turned out to be paid", async () => {
    mockCancelAtGateway.mockRejectedValue(new GuestOrderError(409, "ORDER_ALREADY_PAID", "x"))

    await expect(
      chargeGuestOrder({ displayId: "IDP-20261208-0001", channel: "qris", token: TOKEN })
    ).rejects.toMatchObject({ status: 409, code: "ORDER_ALREADY_PAID" })
    expect(mockCharge).not.toHaveBeenCalled()
  })

  test("returns 409 PAYMENT_IN_PROGRESS without touching the gateway while another charge holds the lease", async () => {
    routeQueries({ leaseBusy: true })

    await expect(
      chargeGuestOrder({ displayId: "IDP-20261208-0001", channel: "qris", token: TOKEN })
    ).rejects.toMatchObject({ status: 409, code: "PAYMENT_IN_PROGRESS" })
    expect(mockCancelAtGateway).not.toHaveBeenCalled()
    expect(mockCharge).not.toHaveBeenCalled()
    expect(mockQuery.mock.calls.some(([sql]) => String(sql).includes("SET charge_lease_until = NULL"))).toBe(false)
  })

  test("maps an attempt-number collision (UNIQUE midtrans_order_id) to 409 instead of a raw 500", async () => {
    mockCancelAtGateway.mockResolvedValue(undefined)
    const base = mockQuery.getMockImplementation()!
    mockQuery.mockImplementation(async (sql: string, params?: unknown[]) => {
      if (sql.includes("INSERT INTO interdispo_payment_attempts")) {
        throw Object.assign(new Error("duplicate key"), {
          code: "23505",
          constraint: "interdispo_payment_attempts_midtrans_order_id_key",
        })
      }
      return base(sql, params)
    })

    await expect(
      chargeGuestOrder({ displayId: "IDP-20261208-0001", channel: "qris", token: TOKEN })
    ).rejects.toMatchObject({ status: 409, code: "PAYMENT_IN_PROGRESS" })
  })
})
