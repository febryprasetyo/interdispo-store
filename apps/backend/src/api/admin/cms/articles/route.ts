import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { createCmsArticle, getDistinctTags, listCmsArticles, validateArticleUpsertPayload } from "../../../../lib/cms"
import { queryInt, queryString, sendCmsError, sendValidationError } from "../../../cms-http"

/** GET /admin/cms/articles?status=&tag=&q=&featured=&limit=&offset= */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const status = queryString(req.query.status)
  const featured = queryString(req.query.featured)
  try {
    const [list, tags] = await Promise.all([
      listCmsArticles({
        status: status === "draft" || status === "published" ? status : undefined,
        tag: queryString(req.query.tag),
        q: queryString(req.query.q),
        featured: featured === "true" ? true : featured === "false" ? false : undefined,
        limit: queryInt(req.query.limit, 100),
        offset: queryInt(req.query.offset, 0),
      }),
      getDistinctTags(),
    ])
    res.status(200).json({ ...list, tags })
  } catch (error) {
    sendCmsError(res, error, "list articles")
  }
}

/** POST /admin/cms/articles */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const result = validateArticleUpsertPayload(req.body)
  if (!result.success) return sendValidationError(res, result.issues)
  try {
    res.status(201).json({ item: await createCmsArticle(result.data) })
  } catch (error) {
    sendCmsError(res, error, "create article")
  }
}
