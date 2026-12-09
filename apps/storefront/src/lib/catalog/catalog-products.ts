import { storefrontServerApi } from "@/lib/api/server"
import type { Product } from "@/lib/api/types"
import { catalogProductQuery } from "./catalog-params"

/** Server-side products for a catalog URL; same query the client hook derives from that URL. */
export async function getCatalogProducts(
  params: URLSearchParams,
  categorySlug?: string
): Promise<Product[]> {
  try {
    const { products } = await storefrontServerApi.getProducts(catalogProductQuery(params, categorySlug))
    return products
  } catch {
    return []
  }
}
