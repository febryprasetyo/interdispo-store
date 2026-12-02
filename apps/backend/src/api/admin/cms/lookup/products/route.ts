import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadPublishedProducts, popularFirst } from "../../../../../lib/cms"
import { queryInt, queryString, sendCmsError } from "../../../../cms-http"

/** GET /admin/cms/lookup/products?q=&ids=a,b&category=&limit= — published products for CMS pickers & previews. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const q = queryString(req.query.q)?.toLowerCase()
  const ids = queryString(req.query.ids)?.split(",").filter(Boolean)
  const category = queryString(req.query.category)
  const limit = Math.min(Math.max(queryInt(req.query.limit, 30), 1), 100)
  try {
    const all = await loadPublishedProducts()
    let products = all
    if (ids?.length) {
      const byId = new Map(all.map((p) => [p.id, p]))
      products = ids.map((id) => byId.get(id)).filter((p): p is (typeof all)[number] => Boolean(p))
    } else if (category) {
      // Same ordering the storefront uses for automatic category showcases.
      products = all.filter((p) => p.categorySlug === category).sort(popularFirst)
    } else if (q) {
      products = all.filter((p) => `${p.title} ${p.sku} ${p.categoryName}`.toLowerCase().includes(q))
    }
    res.status(200).json({
      products: products.slice(0, limit).map((p) => ({
        id: p.id,
        title: p.title,
        sku: p.sku,
        imageUrl: p.imageUrl,
        price: p.price,
        originalPrice: p.originalPrice ?? null,
        discountPercent: p.discountPercent ?? null,
        categorySlug: p.categorySlug,
        categoryName: p.categoryName,
        stock: p.stock,
        slug: p.slug,
        kemasanUnit: p.metadata.kemasan_unit,
        permitType: p.metadata.nie_akd_akl?.toUpperCase().startsWith("AKL") ? "AKL" : "AKD",
      })),
    })
  } catch (error) {
    sendCmsError(res, error, "lookup products")
  }
}
