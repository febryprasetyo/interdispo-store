import { z } from "zod"
import type { CheckoutCompleteInput, TrackOrderInput } from "./types"

const checkoutItemSchema = z
  .object({
    variantId: z.string().trim().min(1).optional(),
    sku: z.string().trim().min(1).optional(),
    quantity: z.number().int().min(1).max(1000),
  })
  .refine((item) => Boolean(item.variantId || item.sku), {
    message: "Setiap item wajib memiliki variantId atau sku.",
  })

const pointsQuoteSchema = z.object({
  items: z.array(checkoutItemSchema).min(1, "Keranjang belanja tidak boleh kosong."),
  promoCode: z.string().trim().optional(),
})

export type PointsQuoteInput = z.infer<typeof pointsQuoteSchema>

export function validatePointsQuoteInput(
  raw: unknown
): { success: true; data: PointsQuoteInput } | { success: false; message: string } {
  const parsed = pointsQuoteSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Data tidak valid." }
  }
  return { success: true, data: parsed.data }
}

const checkoutSchema = z.object({
  items: z.array(checkoutItemSchema).min(1, "Keranjang belanja tidak boleh kosong."),
  customer: z.object({
    name: z.string().trim().min(2, "Nama penerima minimal 2 karakter."),
    phone: z.string().trim().min(8, "Nomor telepon tidak valid."),
    email: z.string().trim().email("Format email tidak valid."),
  }),
  shipping: z.object({
    areaId: z.string().trim().min(1, "Area tujuan pengiriman wajib dipilih."),
    streetAddress: z.string().trim().min(5, "Alamat jalan wajib diisi lengkap."),
    postalCode: z.string().trim().min(4, "Kode pos wajib diisi."),
    destinationLatitude: z.number().finite().optional(),
    destinationLongitude: z.number().finite().optional(),
    pinpointNote: z.string().trim().optional(),
    courierCode: z.string().trim().min(1, "Kurir pengiriman wajib dipilih."),
    courierServiceCode: z.string().trim().min(1, "Layanan kurir wajib dipilih."),
    insuranceEnabled: z.boolean().default(false),
  }),
  promoCode: z.string().trim().optional(),
  /** Poin Dispo to spend on this order (signed-in customers only; validated in the transaction). */
  pointsToRedeem: z.number().int().min(0).max(10_000_000).optional(),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: "Anda wajib menyetujui syarat & ketentuan unboxing paket." }),
  }),
  idempotencyKey: z.string().trim().min(8, "idempotencyKey tidak valid."),
})

const ratesSchema = z.object({
  areaId: z.string().trim().min(1, "areaId wajib diisi."),
  destinationPostalCode: z.string().trim().optional(),
  postalCode: z.string().trim().optional(),
  destinationLatitude: z.number().finite().optional(),
  destinationLongitude: z.number().finite().optional(),
  weightGrams: z.number().positive().optional(),
  subtotal: z.number().min(0).optional(),
})

const trackOrderSchema = z
  .object({
    displayId: z.string().trim().min(4, "Nomor pesanan wajib diisi."),
    contact: z.string().trim().optional(),
    guestToken: z.string().trim().optional(),
  })
  .refine((v) => Boolean(v.contact || v.guestToken), {
    message: "Masukkan email/nomor telepon pemesan atau token pesanan.",
  })

export function validateCheckoutInput(
  raw: unknown
): { success: true; data: CheckoutCompleteInput } | { success: false; message: string } {
  const parsed = checkoutSchema.safeParse(raw)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return { success: false, message: first?.message ?? "Data checkout tidak valid." }
  }
  return { success: true, data: parsed.data }
}

export function validateRatesInput(raw: unknown):
  | {
      success: true
      data: {
        areaId: string
        destinationPostalCode?: string
        destinationLatitude?: number
        destinationLongitude?: number
        weightGrams: number
        subtotal: number
      }
    }
  | { success: false; message: string } {
  const parsed = ratesSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Data tarif pengiriman tidak valid.",
    }
  }
  return {
    success: true,
    data: {
      areaId: parsed.data.areaId,
      destinationPostalCode: parsed.data.destinationPostalCode ?? parsed.data.postalCode,
      destinationLatitude: parsed.data.destinationLatitude,
      destinationLongitude: parsed.data.destinationLongitude,
      weightGrams: Math.max(100, Math.round(parsed.data.weightGrams ?? 1000)),
      subtotal: Math.max(0, Math.round(parsed.data.subtotal ?? 0)),
    },
  }
}

export function validateTrackOrderInput(
  raw: unknown
): { success: true; data: TrackOrderInput } | { success: false; message: string } {
  const parsed = trackOrderSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Data pelacakan pesanan tidak valid.",
    }
  }
  return { success: true, data: parsed.data }
}
