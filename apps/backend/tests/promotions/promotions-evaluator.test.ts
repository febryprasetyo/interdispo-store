import type { PromotionPublicItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { evaluatePromotion } from "../../src/lib/promotions/evaluator"

function makePromo(overrides: Partial<PromotionPublicItem> = {}): PromotionPublicItem {
  return {
    id: "promo_1",
    code: "MEDIS10",
    type: "standard",
    title: "Diskon Medis 10%",
    description: null,
    is_active: true,
    starts_at: "2026-01-01T00:00:00.000Z",
    ends_at: "2027-01-01T00:00:00.000Z",
    budget_limit: 100,
    budget_used: 5,
    application_method: {
      type: "percentage",
      value: 10,
      target_type: "order",
      allocation: "across",
      max_quantity: null,
      min_subtotal: 100000,
    },
    ...overrides,
  }
}

describe("Medusa promotion evaluator", () => {
  const now = new Date("2026-06-01T00:00:00.000Z")

  test("evaluates percentage order discount when min_subtotal is met", () => {
    const res = evaluatePromotion(makePromo(), { subtotal: 250000, shippingFee: 20000, now })
    expect(res.is_valid).toBe(true)
    expect(res.order_discount_amount).toBe(25000)
    expect(res.shipping_discount_amount).toBe(0)
    expect(res.discount_amount).toBe(25000)
  })

  test("evaluates fixed shipping discount capped at shippingFee", () => {
    const promo = makePromo({
      code: "ONGKIR15",
      application_method: {
        type: "fixed",
        value: 15000,
        target_type: "shipping",
        allocation: "across",
        max_quantity: null,
        min_subtotal: 50000,
      },
    })
    const res = evaluatePromotion(promo, { subtotal: 100000, shippingFee: 10000, now })
    expect(res.is_valid).toBe(true)
    expect(res.shipping_discount_amount).toBe(10000)
    expect(res.order_discount_amount).toBe(0)
    expect(res.discount_amount).toBe(10000)
  })

  test("evaluates fixed order discount with allocation='each' and max_quantity", () => {
    const promo = makePromo({
      application_method: {
        type: "fixed",
        value: 5000,
        target_type: "order",
        allocation: "each",
        max_quantity: 3,
        min_subtotal: null,
      },
    })
    const res = evaluatePromotion(promo, { subtotal: 50000, now })
    expect(res.is_valid).toBe(true)
    expect(res.discount_amount).toBe(15000)
  })

  test("rejects inactive, expired, budget-exhausted, and below-min_subtotal promos", () => {
    expect(evaluatePromotion(makePromo({ is_active: false }), { subtotal: 200000, now }).is_valid).toBe(false)
    expect(
      evaluatePromotion(makePromo({ ends_at: "2026-05-01T00:00:00.000Z" }), { subtotal: 200000, now }).is_valid
    ).toBe(false)
    expect(evaluatePromotion(makePromo({ budget_limit: 10, budget_used: 10 }), { subtotal: 200000, now }).is_valid).toBe(
      false
    )
    const belowMin = evaluatePromotion(makePromo(), { subtotal: 50000, now })
    expect(belowMin.is_valid).toBe(false)
    expect(belowMin.message).toContain("100.000")
  })
})
