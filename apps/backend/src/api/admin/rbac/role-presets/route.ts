import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveStaffActor, sendAccountError } from "../../../../lib/rbac-account/http"
import { createRole, listRoles } from "../../../../lib/rbac-role-service"

interface RoleBody {
  name?: unknown
  description?: unknown
  permissions?: unknown
  reason?: unknown
}

/** Lists system and custom roles with their permission presets and user counts. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ roles: await listRoles() })
  } catch (error) {
    sendAccountError(res, error, "Gagal memuat daftar role.")
  }
}

/** Super Admin only: creates a custom role (audited). */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await resolveStaffActor(req, res)
  if (!actor) return
  const body = (req.body || {}) as RoleBody
  try {
    const role = await createRole({
      actor,
      name: body.name,
      description: body.description,
      permissions: body.permissions,
      reason: body.reason,
    })
    res.status(201).json({ role })
  } catch (error) {
    sendAccountError(res, error, "Gagal membuat role.")
  }
}
