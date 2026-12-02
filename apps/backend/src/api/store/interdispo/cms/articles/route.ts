import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getDistinctTags, listCmsArticles } from "../../../../../lib/cms"
import { queryInt, queryString, sendCmsError } from "../../../../cms-http"

/** GET /store/interdispo/cms/articles?tag=&q=&limit=&offset= (published only) */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const [list, tags] = await Promise.all([
      listCmsArticles({
        status: "published",
        tag: queryString(req.query.tag),
        q: queryString(req.query.q),
        limit: Math.min(queryInt(req.query.limit, 24), 50),
        offset: queryInt(req.query.offset, 0),
      }),
      getDistinctTags("published"),
    ])
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ ...list, tags })
  } catch (error) {
    sendCmsError(res, error, "public articles")
  }
}
