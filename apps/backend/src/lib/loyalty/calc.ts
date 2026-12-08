import type { LoyaltySettings } from "@interdispo/shared-types" with { "resolution-mode": "import" }

/**
 * Pure Poin Dispo arithmetic (no I/O), shared by the ledger services and unit tests.
 */

function toAmount(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/**
 * Rupiah amount that earns points: product subtotal minus the order-level promo discount and
 * the points discount. Shipping, shipping discounts and insurance never count.
 * Orders placed before `order_discount_amount` was stored only have the combined
 * `discount_amount`, which is used instead (never over-awards).
 */
export function computeEarnBasis(
  metadata: Record<string, unknown> | null | undefined,
  pointsDiscountAmount = 0
): number {
  const meta = metadata ?? {}
  const subtotal = toAmount(meta.subtotal)
  const orderDiscount =
    meta.order_discount_amount !== undefined && meta.order_discount_amount !== null
      ? toAmount(meta.order_discount_amount)
      : toAmount(meta.discount_amount)
  return Math.max(0, Math.round(subtotal - orderDiscount - toAmount(pointsDiscountAmount)))
}

export function computeEarnPoints(basis: number, earnRupiahPerPoint: number): number {
  if (!(earnRupiahPerPoint > 0) || !(basis > 0)) return 0
  return Math.floor(basis / earnRupiahPerPoint)
}

/**
 * Points to take back for one refund. A refund of `refundAmount` out of `basis` takes back the
 * same share of the earned points; a missing/zero amount or basis means a full refund.
 * Never takes back more than what is still left after earlier clawbacks.
 */
export function computeClawbackPoints(params: {
  earnedPoints: number
  basis: number
  refundAmount: number | null
  alreadyClawedBack: number
}): number {
  const earned = Math.max(0, Math.round(params.earnedPoints))
  const left = Math.max(0, earned - Math.max(0, Math.round(params.alreadyClawedBack)))
  if (left === 0) return 0
  const refund = params.refundAmount ?? 0
  const isFull = !(refund > 0) || !(params.basis > 0)
  const target = isFull ? earned : Math.round(earned * Math.min(1, refund / params.basis))
  return Math.min(left, Math.max(0, target))
}

export interface RedeemCap {
  usablePoints: number
  reasonIfZero: "disabled" | "below_minimum" | "negative_balance" | null
}

/**
 * Most points usable on a cart: limited by the balance and by `maxRedeemPercent` of the product
 * amount (subtotal after the order-level promo). Below `minRedeemPoints` nothing is usable.
 */
export function computeRedeemCap(params: {
  productAmount: number
  activeBalance: number
  settings: Pick<LoyaltySettings, "pointsEnabled" | "pointValueRupiah" | "minRedeemPoints" | "maxRedeemPercent">
}): RedeemCap {
  const { settings } = params
  if (!settings.pointsEnabled) return { usablePoints: 0, reasonIfZero: "disabled" }
  if (params.activeBalance < 0) return { usablePoints: 0, reasonIfZero: "negative_balance" }
  const pct = Math.min(100, Math.max(0, settings.maxRedeemPercent))
  const value = Math.max(1, settings.pointValueRupiah)
  const maxByPercent = Math.floor((Math.max(0, params.productAmount) * pct) / 100 / value)
  const usable = Math.min(Math.floor(params.activeBalance), maxByPercent)
  if (usable < Math.max(1, settings.minRedeemPoints)) return { usablePoints: 0, reasonIfZero: "below_minimum" }
  return { usablePoints: usable, reasonIfZero: null }
}

/** Share of the points used on an order to give back for a refund (null/0 refund = all). */
export function computeRedeemReturnPoints(params: {
  redeemedPoints: number
  productAmount: number
  refundAmount: number | null
  alreadyReturned: number
}): number {
  const redeemed = Math.max(0, Math.round(params.redeemedPoints))
  const left = Math.max(0, redeemed - Math.max(0, Math.round(params.alreadyReturned)))
  if (left === 0) return 0
  const refund = params.refundAmount ?? 0
  const isFull = !(refund > 0) || !(params.productAmount > 0)
  const target = isFull ? redeemed : Math.round(redeemed * Math.min(1, refund / params.productAmount))
  return Math.min(left, Math.max(0, target))
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date.getTime())
  next.setMonth(next.getMonth() + months)
  return next
}
