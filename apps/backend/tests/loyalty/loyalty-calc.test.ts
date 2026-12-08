import {
  addMonths,
  computeClawbackPoints,
  computeRedeemCap,
  computeRedeemReturnPoints,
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

  describe("computeRedeemCap", () => {
    const settings = { pointsEnabled: true, pointValueRupiah: 100, minRedeemPoints: 50, maxRedeemPercent: 50 }

    test("caps at 50% of the product amount and at the balance", () => {
      expect(computeRedeemCap({ productAmount: 50000, activeBalance: 1000, settings })).toEqual({
        usablePoints: 250,
        reasonIfZero: null,
      })
      expect(computeRedeemCap({ productAmount: 50000, activeBalance: 120, settings })).toEqual({
        usablePoints: 120,
        reasonIfZero: null,
      })
    })

    test("blocks below the minimum, on a negative balance, and when the program is off", () => {
      expect(computeRedeemCap({ productAmount: 50000, activeBalance: 49, settings }).reasonIfZero).toBe("below_minimum")
      expect(computeRedeemCap({ productAmount: 8000, activeBalance: 500, settings }).reasonIfZero).toBe("below_minimum")
      expect(computeRedeemCap({ productAmount: 50000, activeBalance: -3, settings }).reasonIfZero).toBe("negative_balance")
      expect(
        computeRedeemCap({ productAmount: 50000, activeBalance: 500, settings: { ...settings, pointsEnabled: false } })
      ).toEqual({ usablePoints: 0, reasonIfZero: "disabled" })
    })
  })

  describe("computeRedeemReturnPoints", () => {
    test("returns the refunded share, all of it for a full refund, never more than left", () => {
      expect(computeRedeemReturnPoints({ redeemedPoints: 80, productAmount: 50000, refundAmount: 25000, alreadyReturned: 0 })).toBe(40)
      expect(computeRedeemReturnPoints({ redeemedPoints: 80, productAmount: 50000, refundAmount: null, alreadyReturned: 0 })).toBe(80)
      expect(computeRedeemReturnPoints({ redeemedPoints: 80, productAmount: 50000, refundAmount: 50000, alreadyReturned: 40 })).toBe(40)
      expect(computeRedeemReturnPoints({ redeemedPoints: 80, productAmount: 50000, refundAmount: 50000, alreadyReturned: 80 })).toBe(0)
    })
  })

  test("addMonths moves the date forward without mutating the input", () => {
    const start = new Date("2026-12-08T00:00:00.000Z")
    const next = addMonths(start, 12)
    expect(next.getUTCFullYear()).toBe(2027)
    expect(start.toISOString()).toBe("2026-12-08T00:00:00.000Z")
  })
})
