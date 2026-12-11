import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { changeOwnPassword } from "../../../../../lib/rbac-account/activation-service"
import { resolveStaffActor, sendAccountError } from "../../../../../lib/rbac-account/http"

interface ChangePasswordBody {
  current_password?: unknown
  new_password?: unknown
}

/**
 * Any signed-in staff member: changes their own password after verifying the current one.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await resolveStaffActor(req, res)
  if (!actor) return

  const body = (req.body || {}) as ChangePasswordBody
  try {
    await changeOwnPassword({
      userId: actor.userId,
      currentPassword: body.current_password,
      newPassword: body.new_password,
      ipAddress: actor.ipAddress,
    })
    res.status(200).json({ changed: true })
  } catch (error) {
    sendAccountError(res, error, "Gagal mengubah kata sandi.")
  }
}
