import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { ProductDetailResponse } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { loadPublishedProducts, relatedProducts } from "../../../../../lib/catalog"
import { sendCmsError } from "../../../../cms-http"

/** GET /store/interdispo/products/:slug — published product + up to 4 related products. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const catalog = await loadPublishedProducts()
    const product = catalog.find((p) => p.slug === req.params.slug)
    if (!product) {
      res.status(404).json({ type: "not_found", code: "PRODUCT_NOT_FOUND", message: "Produk tidak ditemukan." })
      return
    }
    const body: ProductDetailResponse = { product, related: relatedProducts(catalog, product) }
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(body)
  } catch (error) {
    sendCmsError(res, error, "public product detail")
  }
}
