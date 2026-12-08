import type { CheckoutFormErrors } from "./checkout-constants"

export interface CheckoutValidationInput {
  customerName: string
  customerPhone: string
  customerEmail: string
  hasArea: boolean
  streetAddress: string
  postalCode: string
  hasRate: boolean
  acceptedTerms: boolean
}

/** Pure client-side validation for the 1-page checkout form; returns an empty object when valid. */
export function validateCheckoutForm(input: CheckoutValidationInput): CheckoutFormErrors {
  const next: CheckoutFormErrors = {}
  if (input.customerName.trim().length < 2) {
    next.customerName = "Masukkan nama lengkap penerima."
  }
  if (input.customerPhone.replace(/\D/g, "").length < 9) {
    next.customerPhone = "Masukkan nomor WhatsApp aktif (min. 9 digit)."
  }
  if (!input.customerEmail.trim() || !input.customerEmail.includes("@")) {
    next.customerEmail = "Masukkan alamat email yang valid untuk invoice."
  }
  if (!input.hasArea) {
    next.area = "Pilih kecamatan / kota pengiriman."
  }
  if (input.streetAddress.trim().length < 8) {
    next.streetAddress = "Masukkan alamat lengkap jalan, nomor rumah, dan patokan."
  }
  if (input.postalCode.trim().length < 5) {
    next.postalCode = "Kode pos wajib 5 digit."
  }
  if (!input.hasRate) {
    next.rate = "Pilih salah satu layanan kurir."
  }
  if (!input.acceptedTerms) {
    next.acceptedTerms = "Anda wajib menyetujui syarat & kebijakan video unboxing paket."
  }
  return next
}
