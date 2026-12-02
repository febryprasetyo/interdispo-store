import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getPublishedStaticPageBySlug } from "../../../../../lib/cms"
import { sendCmsError } from "../../../../cms-http"

/** GET /store/interdispo/static-pages/:slug — published static page (404 when draft or missing). */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const page = await getPublishedStaticPageBySlug(req.params.slug)
    if (!page) {
      res.status(404).json({
        type: "not_found",
        code: "CMS_STATIC_PAGE_NOT_FOUND",
        message: "Halaman tidak ditemukan.",
      })
      return
    }
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ page })
  } catch (error) {
    sendCmsError(res, error, "public static page")
  }
}
