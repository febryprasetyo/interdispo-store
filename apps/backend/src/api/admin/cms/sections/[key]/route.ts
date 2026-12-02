import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getCmsSection, isCmsSectionKey, upsertCmsSection, validateSectionPayload } from "../../../../../lib/cms"
import { resolveActorEmail, sendCmsError, sendValidationError } from "../../../../cms-http"

function invalidKey(res: MedusaResponse, key: string) {
  res.status(400).json({ type: "invalid_data", code: "CMS_UNKNOWN_SECTION", message: `Seksi CMS "${key}" tidak dikenal.` })
}

/** GET /admin/cms/sections/:key */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const key = req.params.key
  if (!isCmsSectionKey(key)) return invalidKey(res, key)
  try {
    res.status(200).json(await getCmsSection(key))
  } catch (error) {
    sendCmsError(res, error, `get section ${key}`)
  }
}

/** PUT /admin/cms/sections/:key — body is `{ payload }` or the payload itself. */
export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const key = req.params.key
  if (!isCmsSectionKey(key)) return invalidKey(res, key)
  const body = (req.body ?? {}) as Record<string, unknown>
  const raw = body && typeof body === "object" && "payload" in body ? body.payload : body
  const result = validateSectionPayload(key, raw)
  if (!result.success) return sendValidationError(res, result.issues)
  try {
    res.status(200).json(await upsertCmsSection(key, result.data, await resolveActorEmail(req)))
  } catch (error) {
    sendCmsError(res, error, `save section ${key}`)
  }
}
