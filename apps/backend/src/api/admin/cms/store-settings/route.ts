import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  getAdminStoreSettings,
  saveAdminStoreSettings,
  validateStoreSettingsPutPayload,
} from "../../../../lib/cms"
import { resolveActorEmail, sendCmsError, sendValidationError } from "../../../cms-http"

/** GET /admin/cms/store-settings — full unification CMS config (including inactive items). */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    res.status(200).json(await getAdminStoreSettings())
  } catch (error) {
    sendCmsError(res, error, "get admin store settings")
  }
}

/** PUT /admin/cms/store-settings — validates & saves any provided subset of store settings. */
export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const result = validateStoreSettingsPutPayload(req.body)
  if (!result.success) return sendValidationError(res, result.issues)
  try {
    const actorEmail = await resolveActorEmail(req)
    res.status(200).json(await saveAdminStoreSettings(result.data, actorEmail))
  } catch (error) {
    sendCmsError(res, error, "save admin store settings")
  }
}
