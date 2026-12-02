import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getPublishedArticleBySlug, hydrateProductsByIds, listCmsArticles } from "../../../../../../lib/cms"
import { sendCmsError } from "../../../../../cms-http"

/** GET /store/interdispo/cms/articles/:slug — published article + related products & articles. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const article = await getPublishedArticleBySlug(req.params.slug)
    if (!article) {
      res.status(404).json({ type: "not_found", code: "CMS_ARTICLE_NOT_FOUND", message: "Artikel tidak ditemukan." })
      return
    }
    const [relatedProducts, sameTag] = await Promise.all([
      hydrateProductsByIds(article.relatedProductIds.slice(0, 4)),
      listCmsArticles({ status: "published", tag: article.tag, excludeId: article.id, limit: 3 }),
    ])
    let relatedArticles = sameTag.items
    if (relatedArticles.length < 3) {
      const others = await listCmsArticles({ status: "published", excludeId: article.id, limit: 6 })
      const seen = new Set(relatedArticles.map((a) => a.id))
      relatedArticles = [...relatedArticles, ...others.items.filter((a) => !seen.has(a.id))].slice(0, 3)
    }
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ article, relatedProducts, relatedArticles })
  } catch (error) {
    sendCmsError(res, error, "public article detail")
  }
}
