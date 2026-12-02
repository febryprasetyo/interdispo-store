import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  getPaymentSettingsWithMode,
  savePaymentSettingsAndSync,
  validatePaymentSettingsPayload,
} from "../../../../lib/payments"
import { resolveActorEmail, sendCmsError, sendValidationError } from "../../../cms-http"

/** GET /admin/settings/payments — returns payment settings & active provider mode. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(await getPaymentSettingsWithMode())
  } catch (error) {
    sendCmsError(res, error, "get payment settings")
  }
}

/** PUT /admin/settings/payments — validates, saves payment_settings & syncs store_config.paymentMethods. */
export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const result = validatePaymentSettingsPayload(req.body)
  if (!result.success) return sendValidationError(res, result.issues)
  try {
    const actorEmail = await resolveActorEmail(req)
    res.status(200).json(await savePaymentSettingsAndSync(result.data, actorEmail))
  } catch (error) {
    sendCmsError(res, error, "save payment settings")
  }
}
