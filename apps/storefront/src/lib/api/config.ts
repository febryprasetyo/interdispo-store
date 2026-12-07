export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "/api"

export const IS_EXTERNAL_API = Boolean(process.env.NEXT_PUBLIC_API_BASE_URL)

/**
 * Server-side Medusa backend origin for CMS & homepage data (never exposed to the browser).
 * Wajib diisi: storefront tidak punya data cadangan lokal.
 */
export const SERVER_BACKEND_URL = (
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  ""
).replace(/\/$/, "")

const RAW_PUBLISHABLE_KEY =
  process.env.MEDUSA_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

/** Medusa v2 requires x-publishable-api-key on every /store/* request. */
export const MEDUSA_PUBLISHABLE_KEY = RAW_PUBLISHABLE_KEY.startsWith("CHANGE_ME") ? "" : RAW_PUBLISHABLE_KEY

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
  storeSettings: "/store/interdispo/store-settings",
  staticPageBySlug: (slug: string) => `/store/interdispo/static-pages/${slug}`,
  promotions: "/store/interdispo/promotions",
  cmsShell: "/store/interdispo/cms/shell",
  cmsStoreLocation: "/store/interdispo/cms/store-location",
  cmsArticles: "/store/interdispo/cms/articles",
  cmsArticleBySlug: (slug: string) => `/store/interdispo/cms/articles/${slug}`,
} as const
