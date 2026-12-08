import {
  addMonths,
  computeClawbackPoints,
  computeEarnBasis,
  computeEarnPoints,
} from "../../src/lib/loyalty/calc"

describe("Poin Dispo calc", () => {
  describe("computeEarnBasis", () => {
    test("uses product subtotal minus the order-level promo; shipping and insurance never count", () => {
      expect(
        computeEarnBasis({
          subtotal: 125000,
          order_discount_amount: 5000,
          discount_amount: 15000,
          shipping_fee: 20000,
          insurance_fee: 3500,
          gross_amount: 143500,
        })
      ).toBe(120000)
    })

    test("falls back to the combined discount for orders placed before order_discount_amount existed", () => {
      expect(computeEarnBasis({ subtotal: 100000, discount_amount: 10000 })).toBe(90000)
    })

    test("subtracts the points discount and never goes below zero", () => {
      expect(computeEarnBasis({ subtotal: 50000, order_discount_amount: 0 }, 20000)).toBe(30000)
      expect(computeEarnBasis({ subtotal: 5000, order_discount_amount: 9000 })).toBe(0)
      expect(computeEarnBasis(null)).toBe(0)
    })
  })

  describe("computeEarnPoints", () => {
    test("rounds down per Rupiah-per-point", () => {
      expect(computeEarnPoints(120000, 10000)).toBe(12)
      expect(computeEarnPoints(25500, 10000)).toBe(2)
      expect(computeEarnPoints(9999, 10000)).toBe(0)
    })

    test("returns 0 for an invalid rate or basis", () => {
      expect(computeEarnPoints(50000, 0)).toBe(0)
      expect(computeEarnPoints(-1, 10000)).toBe(0)
    })
  })

  describe("computeClawbackPoints", () => {
    test("takes back the refunded share of the earned points", () => {
      expect(
        computeClawbackPoints({ earnedPoints: 12, basis: 120000, refundAmount: 60000, alreadyClawedBack: 0 })
      ).toBe(6)
    })

    test("a missing or zero refund amount means a full refund", () => {
      expect(
        computeClawbackPoints({ earnedPoints: 12, basis: 120000, refundAmount: null, alreadyClawedBack: 0 })
      ).toBe(12)
      expect(
        computeClawbackPoints({ earnedPoints: 12, basis: 120000, refundAmount: 0, alreadyClawedBack: 0 })
      ).toBe(12)
    })

    test("never takes back more than what is left after earlier clawbacks", () => {
      expect(
        computeClawbackPoints({ earnedPoints: 12, basis: 120000, refundAmount: 100000, alreadyClawedBack: 6 })
      ).toBe(6)
      expect(
        computeClawbackPoints({ earnedPoints: 12, basis: 120000, refundAmount: 500000, alreadyClawedBack: 12 })
      ).toBe(0)
    })

    test("a refund larger than the basis is capped at the full earn", () => {
      expect(
        computeClawbackPoints({ earnedPoints: 12, basis: 120000, refundAmount: 999999, alreadyClawedBack: 0 })
      ).toBe(12)
    })
  })

  test("addMonths moves the date forward without mutating the input", () => {
    const start = new Date("2026-12-08T00:00:00.000Z")
    const next = addMonths(start, 12)
    expect(next.getUTCFullYear()).toBe(2027)
    expect(start.toISOString()).toBe("2026-12-08T00:00:00.000Z")
  })
})
