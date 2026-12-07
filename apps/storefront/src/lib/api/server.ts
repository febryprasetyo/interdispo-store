import { API_ENDPOINTS } from "./config"
import { serverBackendFetch, serverCmsFetch } from "./backend-fetch"
import { productQueryToSearchParams } from "./product-query"
import {
  mockGetCategories,
  mockGetCmsArticleBySlug,
  mockGetCmsArticles,
  mockGetCmsShell,
  mockGetHomepage,
  mockGetProductBySlug,
  mockGetProducts,
  mockGetStaticPageBySlug,
  mockGetStoreConfig,
  mockGetStoreLocation,
  mockGetStoreSettings,
} from "./mock-service"
import {
  MOCK_BEST_SELLERS,
  MOCK_EDUKASI_SETTINGS,
  MOCK_STORE_BRANDING_POLICIES,
} from "./mocks/unification-mock"
import type {
  BestSellersConfig,
  Category,
  CmsArticleDetailPayload,
  CmsArticleListPayload,
  CmsShellPayload,
  HomepagePayload,
  Product,
  ProductDetailResponse,
  ProductListResponse,
  ProductQueryOptions,
  StaticPageRecord,
  StoreConfigResponse,
  StoreLocationConfig,
  StoreSettingsPublicPayload,
} from "./types"

type RawHomepagePayload = Omit<HomepagePayload, "bestSellers"> & {
  bestSellers?: Product[] | { config?: BestSellersConfig; products?: Product[] }
}

function normalizeHomepagePayload(raw: RawHomepagePayload): HomepagePayload {
  const bs = raw.bestSellers
  const bestSellers = Array.isArray(bs) ? bs : (bs?.products ?? [])
  const bestSellersConfig =
    raw.bestSellersConfig ?? (!Array.isArray(bs) ? bs?.config : undefined) ?? MOCK_BEST_SELLERS
  return {
    ...raw,
    bestSellersConfig,
    bestSellers,
    edukasiSettings: raw.edukasiSettings ?? MOCK_EDUKASI_SETTINGS,
  }
}

function normalizeCmsShellPayload(raw: CmsShellPayload): CmsShellPayload {
  return {
    ...raw,
    branding: { ...MOCK_STORE_BRANDING_POLICIES.branding, ...(raw.branding ?? {}) },
    headerNavLinks: Array.isArray(raw.headerNavLinks)
      ? raw.headerNavLinks
      : MOCK_STORE_BRANDING_POLICIES.headerNavLinks,
    footerServiceLinks: Array.isArray(raw.footerServiceLinks)
      ? raw.footerServiceLinks
      : MOCK_STORE_BRANDING_POLICIES.footerServiceLinks,
    footerInfoLinks: Array.isArray(raw.footerInfoLinks)
      ? raw.footerInfoLinks
      : MOCK_STORE_BRANDING_POLICIES.footerInfoLinks,
    businessRules: { ...MOCK_STORE_BRANDING_POLICIES.businessRules, ...(raw.businessRules ?? {}) },
  }
}

function normalizeStoreSettingsPayload(
  raw: Partial<StoreSettingsPublicPayload>
): StoreSettingsPublicPayload {
  const fallback = mockGetStoreSettings()
  return {
    branding: { ...fallback.branding, ...(raw.branding ?? {}) },
    businessRules: { ...fallback.businessRules, ...(raw.businessRules ?? {}) },
    policies: {
      ...fallback.policies,
      ...(raw.policies ?? {}),
      unboxingPolicyPoints: Array.isArray(raw.policies?.unboxingPolicyPoints)
        ? raw.policies.unboxingPolicyPoints
        : fallback.policies.unboxingPolicyPoints,
    },
    edukasiSettings: { ...fallback.edukasiSettings, ...(raw.edukasiSettings ?? {}) },
    paymentMethods: Array.isArray(raw.paymentMethods) ? raw.paymentMethods : fallback.paymentMethods,
    shippingPartners: Array.isArray(raw.shippingPartners)
      ? raw.shippingPartners
      : fallback.shippingPartners,
    paymentMode: raw.paymentMode ?? fallback.paymentMode,
    shippingMode: raw.shippingMode ?? fallback.shippingMode,
  }
}

export const storefrontServerApi = {
  /** CMS-driven homepage (live backend, mock fallback). */
  async getHomepage(): Promise<HomepagePayload> {
    const raw = await serverCmsFetch<RawHomepagePayload>(API_ENDPOINTS.homepage, mockGetHomepage)
    return normalizeHomepagePayload(raw)
  },

  /** Top Utility Bar, CS contact, branding, nav links, and business rules shared by the global shell. */
  async getCmsShell(): Promise<CmsShellPayload> {
    const raw = await serverCmsFetch<CmsShellPayload>(API_ENDPOINTS.cmsShell, mockGetCmsShell)
    return normalizeCmsShellPayload(raw)
  },

  async getStoreLocation(): Promise<StoreLocationConfig> {
    return serverCmsFetch<StoreLocationConfig>(API_ENDPOINTS.cmsStoreLocation, mockGetStoreLocation)
  },

  /** Storefront footer payment/shipping/marketplace config (live backend, mock fallback). */
  async getStoreConfig(): Promise<StoreConfigResponse> {
    return serverBackendFetch<StoreConfigResponse>(API_ENDPOINTS.storeConfig, mockGetStoreConfig)
  },

  /** Storefront business rules, policies, edukasi settings, and active channels (live backend, mock fallback). */
  async getStoreSettings(): Promise<StoreSettingsPublicPayload> {
    const raw = await serverCmsFetch<Partial<StoreSettingsPublicPayload>>(
      API_ENDPOINTS.storeSettings,
      mockGetStoreSettings
    )
    return normalizeStoreSettingsPayload(raw)
  },

  /** Returns null for unknown or draft static pages (backend 404). */
  async getStaticPageBySlug(slug: string): Promise<StaticPageRecord | null> {
    const res = await serverCmsFetch<StaticPageRecord | { page: StaticPageRecord } | null>(
      API_ENDPOINTS.staticPageBySlug(encodeURIComponent(slug)),
      () => mockGetStaticPageBySlug(slug),
      () => null,
      { treatAny404AsNotFound: true }
    )
    if (!res) return null
    return "page" in res ? res.page : res
  },

  async getCmsArticles(opts: { tag?: string; q?: string } = {}): Promise<CmsArticleListPayload> {
    const qs = new URLSearchParams()
    if (opts.tag) qs.set("tag", opts.tag)
    if (opts.q) qs.set("q", opts.q)
    qs.set("limit", "50")
    return serverCmsFetch<CmsArticleListPayload>(`${API_ENDPOINTS.cmsArticles}?${qs}`, () =>
      mockGetCmsArticles(opts)
    )
  },

  /** Returns null for unknown or draft articles (backend 404). */
  async getCmsArticleBySlug(slug: string): Promise<CmsArticleDetailPayload | null> {
    return serverCmsFetch<CmsArticleDetailPayload | null>(
      API_ENDPOINTS.cmsArticleBySlug(encodeURIComponent(slug)),
      () => mockGetCmsArticleBySlug(slug),
      () => null
    )
  },

  /** Active categories (live backend, mock fallback). */
  async getCategories(): Promise<Category[]> {
    const data = await serverBackendFetch<{ categories: Category[] }>(API_ENDPOINTS.categories, () => ({
      categories: mockGetCategories(),
    }))
    return data.categories ?? []
  },

  /** Filtered, sorted, paginated catalog (live backend, mock fallback). */
  async getProducts(opts: ProductQueryOptions = {}): Promise<ProductListResponse> {
    const qs = productQueryToSearchParams(opts).toString()
    const path = qs ? `${API_ENDPOINTS.products}?${qs}` : API_ENDPOINTS.products
    return serverBackendFetch<ProductListResponse>(path, () => mockGetProducts(opts))
  },

  /** Product detail + related; null when the product does not exist or is not published. */
  async getProductBySlug(slug: string): Promise<ProductDetailResponse | null> {
    return serverBackendFetch<ProductDetailResponse | null>(
      API_ENDPOINTS.productBySlug(encodeURIComponent(slug)),
      () => mockGetProductBySlug(slug),
      () => null
    )
  },
}
