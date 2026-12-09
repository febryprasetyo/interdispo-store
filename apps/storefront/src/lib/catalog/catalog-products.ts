import { cache } from "react"
import { storefrontServerApi } from "@/lib/api/server"
import type { Product } from "@/lib/api/types"
import { catalogProductQuery } from "./catalog-params"

export interface CatalogProductsResult {
  products: Product[]
  /** True when the product API failed; the page should not be indexed in that state. */
  failed: boolean
}

/**
 * Server-side products for a catalog URL (same query the client hook derives from that URL).
 * React-cached per request so generateMetadata and the page share one fetch.
 */
export const loadCatalogProducts = cache(
  async (query: string, categorySlug?: string): Promise<CatalogProductsResult> => {
    try {
      const params = new URLSearchParams(query)
      const { products } = await storefrontServerApi.getProducts(catalogProductQuery(params, categorySlug))
      return { products, failed: false }
    } catch {
      return { products: [], failed: true }
    }
  }
)

export function getCatalogProducts(
  params: URLSearchParams,
  categorySlug?: string
): Promise<CatalogProductsResult> {
  return loadCatalogProducts(params.toString(), categorySlug)
}

/** Robots override for a catalog page whose product fetch failed (empty page must not be indexed). */
export const FAILED_CATALOG_ROBOTS = { index: false, follow: true } as const
