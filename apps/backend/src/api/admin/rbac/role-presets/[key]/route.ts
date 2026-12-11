import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveStaffActor, sendAccountError } from "../../../../../lib/rbac-account/http"
import { deleteRole, updateRole } from "../../../../../lib/rbac-role-service"

interface RoleBody {
  name?: unknown
  description?: unknown
  permissions?: unknown
  reason?: unknown
}

/** Super Admin only: updates a role's name (custom roles), description and permission preset. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await resolveStaffActor(req, res)
  if (!actor) return
  const body = (req.body || {}) as RoleBody
  try {
    const role = await updateRole({
      actor,
      key: req.params.key,
      name: body.name,
      description: body.description,
      permissions: body.permissions,
      reason: body.reason,
    })
    res.status(200).json({ role })
  } catch (error) {
    sendAccountError(res, error, "Gagal menyimpan role.")
  }
}

/** Super Admin only: deletes a custom role that no account uses anymore. */
export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const actor = await resolveStaffActor(req, res)
  if (!actor) return
  const body = (req.body || {}) as { reason?: unknown }
  const query = (req.query || {}) as { reason?: unknown }
  try {
    await deleteRole({ actor, key: req.params.key, reason: body.reason ?? query.reason })
    res.status(200).json({ key: req.params.key, deleted: true })
  } catch (error) {
    sendAccountError(res, error, "Gagal menghapus role.")
  }
}
