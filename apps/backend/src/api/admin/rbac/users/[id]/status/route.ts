import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveStaffActor, sendAccountError } from "../../../../../../lib/rbac-account/http"
import { setStaffAccountStatus } from "../../../../../../lib/rbac-account/staff-account-service"

interface StatusBody {
  active?: unknown
  reason?: unknown
}

/**
 * Super Admin only: enables or disables a staff account (audited, with anti-lockout protection).
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await resolveStaffActor(req, res)
  if (!actor) return

  const body = (req.body || {}) as StatusBody
  try {
    const user = await setStaffAccountStatus({
      actor,
      targetUserId: req.params.id,
      active: body.active,
      reason: body.reason,
    })
    res.status(200).json({ user })
  } catch (error) {
    sendAccountError(res, error, "Gagal mengubah status akun staf.")
  }
}
