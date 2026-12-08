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

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date.getTime())
  next.setMonth(next.getMonth() + months)
  return next
}
