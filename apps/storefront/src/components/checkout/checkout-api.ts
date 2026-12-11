import type { CheckoutPointsQuote, PromotionPublicItem, ProviderMode } from "@interdispo/shared-types"
import { formatRupiah } from "@/lib/data/format"
import type { BiteshipAreaOption, BiteshipRateOption } from "@/lib/api/types"
import type { AvailablePromoOption } from "./checkout-constants"

export interface ShippingAreasResponse {
  areas?: BiteshipAreaOption[]
  shippingMode?: ProviderMode
  error?: string
}

export interface ShippingRatesResponse {
  rates?: BiteshipRateOption[]
  freeShippingThreshold?: number
  shippingInsuranceFee?: number
  shippingMode?: ProviderMode
  error?: string
}

export interface CheckoutCompleteRequest {
  items: Array<{ variantId?: string; sku?: string; quantity: number }>
  customer: { name: string; phone: string; email: string }
  shipping: {
    areaId: string
    streetAddress: string
    postalCode: string
    destinationLatitude?: number
    destinationLongitude?: number
    pinpointNote?: string
    courierCode: string
    courierServiceCode: string
    insuranceEnabled: boolean
  }
  promoCode?: string
  pointsToRedeem?: number
  acceptedTerms: true
  idempotencyKey: string
}

export interface CheckoutCompleteApiResponse {
  displayId: string
  orderId: string
  guestToken: string
  grossAmount: number
  expiresAt: string
  paymentMode: ProviderMode
  shippingMode: ProviderMode
}

export interface CheckoutErrorItem {
  variantId?: string
  sku?: string
  title?: string
  requested?: number
  available?: number
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `chk_${crypto.randomUUID()}`
  }
  return `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

export interface RegionsResponse {
  provinces?: string[]
  cities?: string[]
  districts?: string[]
  areas?: BiteshipAreaOption[]
}

export async function fetchRegionsApi(params?: {
  province?: string
  city?: string
  district?: string
}): Promise<RegionsResponse | null> {
  const qs = new URLSearchParams()
  if (params?.province?.trim()) qs.set("province", params.province.trim())
  if (params?.city?.trim()) qs.set("city", params.city.trim())
  if (params?.district?.trim()) qs.set("district", params.district.trim())
  const suffix = qs.toString() ? `?${qs.toString()}` : ""
  const res = await fetch(`/api/store/interdispo/regions${suffix}`)
  if (!res.ok) return null
  return (await res.json()) as RegionsResponse
}

export async function fetchShippingAreasApi(
  query?: string
): Promise<ShippingAreasResponse | null> {
  const qs = query?.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""
  const res = await fetch(`/api/store/interdispo/shipping/areas${qs}`, {
    cache: "no-store",
  })
  if (!res.ok) return null
  return (await res.json()) as ShippingAreasResponse
}

export async function fetchShippingRatesApi(input: {
  areaId: string
  destinationPostalCode?: string
  destinationLatitude?: number
  destinationLongitude?: number
  weightGrams: number
  subtotal: number
}): Promise<ShippingRatesResponse> {
  const res = await fetch("/api/store/interdispo/shipping/rates", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const data = (await res.json().catch(() => ({}))) as ShippingRatesResponse
  if (!res.ok) {
    throw new Error(data.error ?? `Gagal memuat tarif ongkir (${res.status}).`)
  }
  return data
}

export async function fetchActivePromotionsApi(): Promise<AvailablePromoOption[]> {
  const res = await fetch("/api/store/interdispo/promotions", {
    cache: "no-store",
  })
  if (!res.ok) return []
  const data = (await res.json()) as { promotions?: PromotionPublicItem[] }
  const promos = Array.isArray(data.promotions) ? data.promotions : []
  return promos
    .filter((p) => p.is_active)
    .map((p) => ({
      code: p.code,
      title: p.title,
      discountLabel:
        p.application_method.type === "percentage"
          ? `-${p.application_method.value}%`
          : `-${formatRupiah(p.application_method.value)}`,
    }))
}

export async function submitAuthoritativeCheckout(
  payload: CheckoutCompleteRequest
): Promise<
  | { ok: true; data: CheckoutCompleteApiResponse }
  | { ok: false; error: string; code?: string }
> {
  const res = await fetch("/api/store/interdispo/checkout/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })

  const data = (await res.json().catch(() => ({}))) as Partial<CheckoutCompleteApiResponse> & {
    error?: string
    message?: string
    code?: string
    items?: CheckoutErrorItem[]
  }

  if (!res.ok || !data.displayId || !data.guestToken) {
    if (res.status === 409 && data.code === "INSUFFICIENT_STOCK") {
      const detailText =
        Array.isArray(data.items) && data.items.length > 0
          ? ` (${data.items
              .map((i) => `${i.sku || i.title || "Produk"}: tersedia ${i.available ?? 0}`)
              .join(", ")})`
          : ""
      return {
        ok: false,
        error: `${data.error ?? data.message ?? "Stok produk tidak mencukupi."}${detailText}`,
      }
    }
    return {
      ok: false,
      error: data.error ?? data.message ?? `Gagal membuat pesanan (${res.status}).`,
      code: data.code,
    }
  }

  return { ok: true, data: data as CheckoutCompleteApiResponse }
}

export async function chargeGuestOrderPayment(
  displayId: string,
  guestToken: string,
  channel: string
): Promise<boolean> {
  try {
    const res = await fetch(
      `/api/store/interdispo/guest-orders/${encodeURIComponent(displayId)}/charge`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, token: guestToken }),
      }
    )
    return res.ok
  } catch {
    return false
  }
}

/** Poin Dispo usable on the cart; null when the quote cannot be loaded. */
export async function fetchPointsQuote(payload: {
  items: CheckoutCompleteRequest["items"]
  promoCode?: string
}): Promise<CheckoutPointsQuote | null> {
  const res = await fetch("/api/store/interdispo/checkout/points-quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  })
  if (!res.ok) return null
  const data = (await res.json().catch(() => ({}))) as { quote?: CheckoutPointsQuote }
  return data.quote ?? null
}
