import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { createStaticPage, listStaticPages, validateStaticPageUpsert } from "../../../../lib/cms"
import { queryInt, queryString, resolveActorEmail, sendCmsError, sendValidationError } from "../../../cms-http"

/** GET /admin/cms/static-pages?status=&q=&limit=&offset= */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const status = queryString(req.query.status)
  try {
    const list = await listStaticPages({
      status: status === "draft" || status === "published" ? status : undefined,
      q: queryString(req.query.q),
      limit: queryInt(req.query.limit, 100),
      offset: queryInt(req.query.offset, 0),
    })
    res.status(200).json(list)
  } catch (error) {
    sendCmsError(res, error, "list static pages")
  }
}

/** POST /admin/cms/static-pages */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const result = validateStaticPageUpsert(req.body)
  if (!result.success) return sendValidationError(res, result.issues)
  try {
    const actorEmail = await resolveActorEmail(req)
    res.status(201).json({ item: await createStaticPage(result.data, actorEmail) })
  } catch (error) {
    sendCmsError(res, error, "create static page")
  }
}
