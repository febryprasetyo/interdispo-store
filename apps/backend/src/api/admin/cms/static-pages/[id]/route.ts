import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  deleteStaticPage,
  getStaticPageById,
  updateStaticPage,
  validateStaticPageUpsert,
} from "../../../../../lib/cms"
import { resolveActorEmail, sendCmsError, sendValidationError } from "../../../../cms-http"

const notFound = (res: MedusaResponse) =>
  res.status(404).json({
    type: "not_found",
    code: "CMS_STATIC_PAGE_NOT_FOUND",
    message: "Halaman statis tidak ditemukan.",
  })

/** GET /admin/cms/static-pages/:id */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const item = await getStaticPageById(req.params.id)
    if (!item) return notFound(res)
    res.status(200).json({ item })
  } catch (error) {
    sendCmsError(res, error, "get static page")
  }
}

/** PATCH /admin/cms/static-pages/:id */
export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const result = validateStaticPageUpsert(req.body, true)
  if (!result.success) return sendValidationError(res, result.issues)
  try {
    const actorEmail = await resolveActorEmail(req)
    const item = await updateStaticPage(req.params.id, result.data, actorEmail)
    if (!item) return notFound(res)
    res.status(200).json({ item })
  } catch (error) {
    sendCmsError(res, error, "update static page")
  }
}

/** DELETE /admin/cms/static-pages/:id */
export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  try {
    const deleted = await deleteStaticPage(req.params.id)
    if (!deleted) return notFound(res)
    res.status(200).json({ id: req.params.id, deleted: true })
  } catch (error) {
    sendCmsError(res, error, "delete static page")
  }
}
