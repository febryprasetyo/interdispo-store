import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { filterAndSortProducts, loadPublishedProducts, parseProductQuery } from "../../../../lib/catalog"
import { sendCmsError } from "../../../cms-http"

/**
 * GET /store/interdispo/products
 * Query: kategori|categorySlug, q|search, izin (akd|akl), inStock|inStockOnly, minPrice, maxPrice,
 * sort (popular|discount|price-asc|price-desc|newest), limit (<=100), offset. Published products only.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const query = parseProductQuery(req.query as Record<string, unknown>)
    const result = filterAndSortProducts(await loadPublishedProducts(), query)
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (error) {
    sendCmsError(res, error, "public products")
  }
}
