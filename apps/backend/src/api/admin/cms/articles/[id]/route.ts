import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  deleteCmsArticle,
  getCmsArticleById,
  updateCmsArticle,
  validateArticleUpsertPayload,
} from "../../../../../lib/cms"
import { sendCmsError, sendValidationError } from "../../../../cms-http"

const notFound = (res: MedusaResponse) =>
  res.status(404).json({ type: "not_found", code: "CMS_ARTICLE_NOT_FOUND", message: "Artikel tidak ditemukan." })

/** GET /admin/cms/articles/:id */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const item = await getCmsArticleById(req.params.id)
    if (!item) return notFound(res)
    res.status(200).json({ item })
  } catch (error) {
    sendCmsError(res, error, "get article")
  }
}

/** PATCH /admin/cms/articles/:id (partial payload) */
export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const result = validateArticleUpsertPayload(req.body, true)
  if (!result.success) return sendValidationError(res, result.issues)
  try {
    const item = await updateCmsArticle(req.params.id, result.data)
    if (!item) return notFound(res)
    res.status(200).json({ item })
  } catch (error) {
    sendCmsError(res, error, "update article")
  }
}

/** DELETE /admin/cms/articles/:id */
export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  try {
    const deleted = await deleteCmsArticle(req.params.id)
    if (!deleted) return notFound(res)
    res.status(200).json({ id: req.params.id, deleted: true })
  } catch (error) {
    sendCmsError(res, error, "delete article")
  }
}
