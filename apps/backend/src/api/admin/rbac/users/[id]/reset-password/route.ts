import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  resolveAdminOrigin,
  resolveStaffActor,
  sendAccountError,
} from "../../../../../../lib/rbac-account/http"
import { resetStaffPassword } from "../../../../../../lib/rbac-account/staff-account-service"

/**
 * Super Admin only: issues a new temporary password and a reset link for a staff account.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await resolveStaffActor(req, res)
  if (!actor) return

  try {
    const result = await resetStaffPassword({
      actor,
      adminOrigin: resolveAdminOrigin(req),
      targetUserId: req.params.id,
    })
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (error) {
    sendAccountError(res, error, "Gagal mereset kata sandi staf.")
  }
}
