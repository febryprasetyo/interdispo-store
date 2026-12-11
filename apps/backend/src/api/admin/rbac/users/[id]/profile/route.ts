import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveStaffActor, sendAccountError } from "../../../../../../lib/rbac-account/http"
import { updateStaffProfile } from "../../../../../../lib/rbac-account/staff-profile-service"

/**
 * Super Admin only: updates a staff member's name (audited).
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await resolveStaffActor(req, res)
  if (!actor) return
  const body = (req.body || {}) as { first_name?: unknown; last_name?: unknown }
  try {
    const user = await updateStaffProfile({
      actor,
      targetUserId: req.params.id,
      firstName: body.first_name,
      lastName: body.last_name,
    })
    res.status(200).json({ user })
  } catch (error) {
    sendAccountError(res, error, "Gagal memperbarui profil staf.")
  }
}
