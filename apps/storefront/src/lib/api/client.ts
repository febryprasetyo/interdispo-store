import { API_BASE_URL, API_ENDPOINTS } from "./config"
import { productQueryToSearchParams } from "./product-query"
import type {
  BiteshipAreaOption,
  BiteshipRateOption,
  Category,
  ChargePaymentPayload,
  CheckoutCompletePayload,
  CheckoutCompleteResponse,
  HomepagePayload,
  MedusaPromotion,
  PaymentChargeResponse,
  Product,
  ProductListResponse,
  ProductQueryOptions,
  ShippingRatesPayload,
  StaticPageRecord,
  StoreConfigResponse,
  StoreSettingsPublicPayload,
  TrackedOrderResponse,
  TrackOrderPayload,
  ValidatePromotionPayload,
  ValidatePromotionResponse,
} from "./types"

async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  })

  if (!res.ok) {
    let message = `API request failed (${res.status})`
    try {
      const errBody = (await res.json()) as { error?: string; message?: string }
      message = errBody.error ?? errBody.message ?? message
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message)
  }

  return (await res.json()) as T
}

export const storefrontApi = {
  async getCategories(): Promise<Category[]> {
    const data = await apiFetch<{ categories?: Category[] } | Category[]>(
      API_ENDPOINTS.categories
    )
    return Array.isArray(data) ? data : (data.categories ?? [])
  },

  async getProducts(opts?: ProductQueryOptions): Promise<ProductListResponse> {
    const qs = productQueryToSearchParams(opts).toString()
    return apiFetch<ProductListResponse>(qs ? `${API_ENDPOINTS.products}?${qs}` : API_ENDPOINTS.products)
  },

  async getProductBySlug(
    slug: string
  ): Promise<{ product: Product; related: Product[] } | null> {
    const res = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.productBySlug(encodeURIComponent(slug))}`,
      {
        headers: { "Content-Type": "application/json" },
      }
    )

    if (res.status === 404) return null
    if (!res.ok) {
      throw new Error(`Failed to fetch product "${slug}" (${res.status})`)
    }

    return (await res.json()) as { product: Product; related: Product[] }
  },

  async getHomepage(): Promise<HomepagePayload> {
    return apiFetch<HomepagePayload>(API_ENDPOINTS.homepage)
  },

  async searchShippingAreas(query?: string): Promise<BiteshipAreaOption[]> {
    const qs = query?.trim()
      ? `?q=${encodeURIComponent(query.trim())}`
      : ""
    const data = await apiFetch<
      { areas?: BiteshipAreaOption[] } | BiteshipAreaOption[]
    >(`${API_ENDPOINTS.shippingAreas}${qs}`)
    return Array.isArray(data) ? data : (data.areas ?? [])
  },

  async getShippingRates(
    payload: ShippingRatesPayload
  ): Promise<BiteshipRateOption[]> {
    const data = await apiFetch<
      { rates?: BiteshipRateOption[] } | BiteshipRateOption[]
    >(API_ENDPOINTS.shippingRates, {
      method: "POST",
      body: JSON.stringify(payload),
    })
    return Array.isArray(data) ? data : (data.rates ?? [])
  },

  async completeCheckout(
    payload: CheckoutCompletePayload
  ): Promise<CheckoutCompleteResponse> {
    return apiFetch<CheckoutCompleteResponse>(API_ENDPOINTS.checkoutComplete, {
      method: "POST",
      body: JSON.stringify(payload),
    })
  },

  async chargePayment(
    displayId: string,
    payload: ChargePaymentPayload
  ): Promise<PaymentChargeResponse> {
    return apiFetch<PaymentChargeResponse>(
      API_ENDPOINTS.chargePayment(encodeURIComponent(displayId)),
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    )
  },

  async trackOrder(
    payload: TrackOrderPayload
  ): Promise<TrackedOrderResponse | null> {
    const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.trackOrder}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })

    if (res.status === 404) return null
    if (!res.ok) {
      throw new Error(`Failed to track order (${res.status})`)
    }

    const data = (await res.json()) as
      | { order: TrackedOrderResponse | null }
      | TrackedOrderResponse
    if ("order" in data) {
      return data.order ?? null
    }
    return data
  },

  async getStoreConfig(): Promise<StoreConfigResponse> {
    return apiFetch<StoreConfigResponse>(API_ENDPOINTS.storeConfig)
  },

  async getStoreSettings(): Promise<StoreSettingsPublicPayload> {
    return apiFetch<StoreSettingsPublicPayload>(API_ENDPOINTS.storeSettings)
  },

  async getStaticPageBySlug(slug: string): Promise<StaticPageRecord | null> {
    const res = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.staticPageBySlug(encodeURIComponent(slug))}`,
      { headers: { "Content-Type": "application/json" } }
    )
    if (res.status === 404) return null
    if (!res.ok) {
      throw new Error(`Failed to fetch static page "${slug}" (${res.status})`)
    }
    const data = (await res.json()) as StaticPageRecord | { page: StaticPageRecord }
    return "page" in data ? data.page : data
  },

  async getPromotions(): Promise<MedusaPromotion[]> {
    const res = await apiFetch<{ promotions: MedusaPromotion[] }>(
      API_ENDPOINTS.promotions
    )
    return res.promotions ?? []
  },

  async validatePromotion(
    payload: ValidatePromotionPayload
  ): Promise<ValidatePromotionResponse> {
    return apiFetch<ValidatePromotionResponse>(API_ENDPOINTS.promotions, {
      method: "POST",
      body: JSON.stringify(payload),
    })
  },
}
