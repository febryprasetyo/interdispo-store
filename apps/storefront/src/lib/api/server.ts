import { API_ENDPOINTS } from "./config"
import { serverBackendFetch, serverCmsFetch } from "./backend-fetch"
import { productQueryToSearchParams } from "./product-query"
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
  return {
    ...raw,
    bestSellersConfig: raw.bestSellersConfig ?? (!Array.isArray(bs) ? bs?.config : undefined),
    bestSellers: Array.isArray(bs) ? bs : (bs?.products ?? []),
  }
}

export const storefrontServerApi = {
  /** CMS-driven homepage (backend/CMS). */
  async getHomepage(): Promise<HomepagePayload> {
    const raw = await serverCmsFetch<RawHomepagePayload>(API_ENDPOINTS.homepage)
    return normalizeHomepagePayload(raw)
  },

  /** Top Utility Bar, CS contact, branding, nav links, and business rules shared by the global shell. */
  async getCmsShell(): Promise<CmsShellPayload> {
    return serverCmsFetch<CmsShellPayload>(API_ENDPOINTS.cmsShell)
  },

  async getStoreLocation(): Promise<StoreLocationConfig> {
    return serverCmsFetch<StoreLocationConfig>(API_ENDPOINTS.cmsStoreLocation)
  },

  /** Storefront footer payment/shipping/marketplace config (backend/CMS). */
  async getStoreConfig(): Promise<StoreConfigResponse> {
    return serverBackendFetch<StoreConfigResponse>(API_ENDPOINTS.storeConfig)
  },

  /** Storefront business rules, policies, edukasi settings, and active channels (backend/CMS). */
  async getStoreSettings(): Promise<StoreSettingsPublicPayload> {
    return serverCmsFetch<StoreSettingsPublicPayload>(API_ENDPOINTS.storeSettings)
  },

  /** Returns null for unknown or draft static pages (backend 404). */
  async getStaticPageBySlug(slug: string): Promise<StaticPageRecord | null> {
    const res = await serverCmsFetch<StaticPageRecord | { page: StaticPageRecord } | null>(
      API_ENDPOINTS.staticPageBySlug(encodeURIComponent(slug)),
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
    return serverCmsFetch<CmsArticleListPayload>(`${API_ENDPOINTS.cmsArticles}?${qs}`)
  },

  /** Returns null for unknown or draft articles (backend 404). */
  async getCmsArticleBySlug(slug: string): Promise<CmsArticleDetailPayload | null> {
    return serverCmsFetch<CmsArticleDetailPayload | null>(
      API_ENDPOINTS.cmsArticleBySlug(encodeURIComponent(slug)),
      () => null
    )
  },

  /** Active categories (backend/CMS). */
  async getCategories(): Promise<Category[]> {
    const data = await serverBackendFetch<{ categories: Category[] }>(API_ENDPOINTS.categories)
    return data.categories ?? []
  },

  /** Filtered, sorted, paginated catalog (backend/CMS). */
  async getProducts(opts: ProductQueryOptions = {}): Promise<ProductListResponse> {
    const qs = productQueryToSearchParams(opts).toString()
    const path = qs ? `${API_ENDPOINTS.products}?${qs}` : API_ENDPOINTS.products
    return serverBackendFetch<ProductListResponse>(path)
  },

  /** Product detail + related; null when the product does not exist or is not published. */
  async getProductBySlug(slug: string): Promise<ProductDetailResponse | null> {
    return serverBackendFetch<ProductDetailResponse | null>(
      API_ENDPOINTS.productBySlug(encodeURIComponent(slug)),
      () => null
    )
  },
}
