import { API_BASE_URL, API_ENDPOINTS, IS_EXTERNAL_API } from "./config"
import {
  mockGetCategories,
  mockGetHomepage,
  mockGetProductBySlug,
  mockGetProducts,
} from "./mock-service"
import type {
  Category,
  HomepagePayload,
  Product,
  ProductQueryOptions,
} from "./types"

async function serverFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    next: { revalidate: 60 },
  })

  if (!res.ok) {
    throw new Error(`Server API request failed (${res.status}): ${path}`)
  }

  return (await res.json()) as T
}

export const storefrontServerApi = {
  async getHomepage(): Promise<HomepagePayload> {
    if (!IS_EXTERNAL_API) {
      return mockGetHomepage()
    }
    return serverFetch<HomepagePayload>(API_ENDPOINTS.homepage)
  },

  async getCategories(): Promise<Category[]> {
    if (!IS_EXTERNAL_API) {
      return mockGetCategories()
    }
    const data = await serverFetch<{ categories?: Category[] } | Category[]>(
      API_ENDPOINTS.categories
    )
    return Array.isArray(data) ? data : (data.categories ?? [])
  },

  async getProducts(
    opts?: ProductQueryOptions
  ): Promise<{ products: Product[]; count: number }> {
    if (!IS_EXTERNAL_API) {
      return mockGetProducts(opts)
    }

    const params = new URLSearchParams()
    if (opts?.categorySlug) params.set("categorySlug", opts.categorySlug)
    if (opts?.search) params.set("search", opts.search)
    if (opts?.akdOnly) params.set("akdOnly", "true")
    if (opts?.inStockOnly) params.set("inStockOnly", "true")
    if (opts?.sort) params.set("sort", opts.sort)
    if (typeof opts?.limit === "number") params.set("limit", String(opts.limit))

    const qs = params.toString()
    const path = qs ? `${API_ENDPOINTS.products}?${qs}` : API_ENDPOINTS.products
    return serverFetch<{ products: Product[]; count: number }>(path)
  },

  async getProductBySlug(
    slug: string
  ): Promise<{ product: Product; related: Product[] } | null> {
    if (!IS_EXTERNAL_API) {
      return mockGetProductBySlug(slug)
    }

    const res = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.productBySlug(encodeURIComponent(slug))}`,
      {
        headers: { "Content-Type": "application/json" },
        next: { revalidate: 60 },
      }
    )

    if (res.status === 404) return null
    if (!res.ok) {
      throw new Error(`Failed to fetch product "${slug}" (${res.status})`)
    }

    return (await res.json()) as { product: Product; related: Product[] }
  },
}
