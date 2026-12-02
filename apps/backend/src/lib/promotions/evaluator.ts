import type {
  PromotionApplicationMethod,
  PromotionPublicItem,
  PromotionValidationResult,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { EvaluatePromotionInput } from "./types"

function isWithinDateWindow(promo: PromotionPublicItem, now: Date): boolean {
  if (promo.starts_at) {
    const start = new Date(promo.starts_at)
    if (Number.isFinite(start.getTime()) && now < start) return false
  }
  if (promo.ends_at) {
    const end = new Date(promo.ends_at)
    if (Number.isFinite(end.getTime()) && now > end) return false
  }
  return true
}

function hasRemainingBudget(promo: PromotionPublicItem): boolean {
  if (promo.budget_limit == null) return true
  const used = promo.budget_used ?? 0
  return used < promo.budget_limit
}

function computeRawDiscount(method: PromotionApplicationMethod, baseAmount: number): number {
  if (baseAmount <= 0 || method.value <= 0) return 0
  if (method.type === "percentage") {
    const pct = Math.min(100, Math.max(0, method.value))
    return Math.round((baseAmount * pct) / 100)
  }
  const qtyMultiplier =
    method.allocation === "each" && method.max_quantity && method.max_quantity > 1
      ? method.max_quantity
      : 1
  return Math.round(method.value * qtyMultiplier)
}

/**
 * Evaluates a Medusa promotion against checkout subtotal and optional shipping fee.
 */
export function evaluatePromotion(
  promo: PromotionPublicItem,
  input: EvaluatePromotionInput
): PromotionValidationResult {
  const now = input.now ?? new Date()
  const subtotal = Math.max(0, Math.round(input.subtotal))
  const shippingFee = Math.max(0, Math.round(input.shippingFee ?? 0))

  if (!promo.is_active) {
    return { is_valid: false, message: "Kode promo tidak aktif.", discount_amount: 0 }
  }
  if (!isWithinDateWindow(promo, now)) {
    return { is_valid: false, message: "Kode promo belum berlaku atau sudah kedaluwarsa.", discount_amount: 0 }
  }
  if (!hasRemainingBudget(promo)) {
    return { is_valid: false, message: "Kuota penggunaan kode promo sudah habis.", discount_amount: 0 }
  }

  const method = promo.application_method
  const minSubtotal = method.min_subtotal ?? 0
  if (minSubtotal > 0 && subtotal < minSubtotal) {
    return {
      is_valid: false,
      message: `Minimal belanja Rp ${minSubtotal.toLocaleString("id-ID")} untuk menggunakan kode ini.`,
      discount_amount: 0,
    }
  }

  let orderDiscount = 0
  let shippingDiscount = 0

  if (method.target_type === "shipping") {
    const raw = computeRawDiscount(method, shippingFee)
    shippingDiscount = Math.min(shippingFee, raw)
  } else {
    const raw = computeRawDiscount(method, subtotal)
    orderDiscount = Math.min(subtotal, raw)
  }

  const totalDiscount = orderDiscount + shippingDiscount
  return {
    is_valid: true,
    message: `Promo ${promo.code} berhasil diterapkan.`,
    promotion: promo,
    discount_amount: totalDiscount,
    order_discount_amount: orderDiscount,
    shipping_discount_amount: shippingDiscount,
  }
}
