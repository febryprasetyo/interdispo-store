import promotionsJson from "@/mocks/data/promotions.json"
import type {
  MedusaPromotion,
  ValidatePromotionPayload,
  ValidatePromotionResponse,
} from "../types"

export function mockGetPromotions(): MedusaPromotion[] {
  return (promotionsJson.promotions as MedusaPromotion[]).filter(
    (p) => p.is_active
  )
}

export function mockValidatePromotion(
  payload: ValidatePromotionPayload
): ValidatePromotionResponse {
  const code = payload.code?.trim().toUpperCase()
  if (!code) {
    return {
      is_valid: false,
      message: "Kode voucher tidak boleh kosong.",
      discount_amount: 0,
    }
  }

  const promo = (promotionsJson.promotions as MedusaPromotion[]).find(
    (p) => p.code.toUpperCase() === code && p.is_active
  )

  if (!promo) {
    return {
      is_valid: false,
      message: "Kode voucher tidak valid atau sudah tidak aktif.",
      discount_amount: 0,
    }
  }

  const minSubtotal = promo.application_method.min_subtotal ?? 0
  if (payload.subtotal < minSubtotal) {
    return {
      is_valid: false,
      message: `Minimal belanja Rp ${minSubtotal.toLocaleString("id-ID")} untuk menggunakan voucher ini.`,
      discount_amount: 0,
      promotion: promo,
    }
  }

  let discount = 0
  if (promo.application_method.type === "fixed") {
    discount = promo.application_method.value
  } else if (promo.application_method.type === "shipping") {
    const shippingFee = payload.shipping_fee ?? 0
    discount = Math.min(
      promo.application_method.value,
      shippingFee > 0 ? shippingFee : promo.application_method.value
    )
  } else if (promo.application_method.type === "percentage") {
    discount = Math.round(
      (payload.subtotal * promo.application_method.value) / 100
    )
  }

  return {
    is_valid: true,
    promotion: promo,
    discount_amount: Math.max(0, discount),
  }
}
