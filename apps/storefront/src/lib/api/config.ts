export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "/api"

export const IS_EXTERNAL_API = Boolean(process.env.NEXT_PUBLIC_API_BASE_URL)

export const API_ENDPOINTS = {
  categories: "/store/interdispo/categories",
  products: "/store/interdispo/products",
  productBySlug: (slug: string) => `/store/interdispo/products/${slug}`,
  homepage: "/store/interdispo/homepage",
  shippingAreas: "/store/interdispo/shipping/areas",
  shippingRates: "/store/interdispo/shipping/rates",
  checkoutComplete: "/store/interdispo/checkout/complete",
  chargePayment: (displayId: string) =>
    `/store/interdispo/guest-orders/${displayId}/charge`,
  trackOrder: "/store/interdispo/track-order",
  storeConfig: "/store/interdispo/store-config",
  promotions: "/store/interdispo/promotions",
} as const
