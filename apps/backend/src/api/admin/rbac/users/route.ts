import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { IAuthModuleService, IUserModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import {
  resolveAdminOrigin,
  resolveStaffActor,
  sendAccountError,
} from "../../../../lib/rbac-account/http"
import { createStaffAccount } from "../../../../lib/rbac-account/staff-account-service"
import { listRbacUsers } from "../../../../lib/rbac-store"

/**
 * Lists all admin staff accounts with their effective role presets and overrides.
 */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    const data = await listRbacUsers()
    res.status(200).json(data)
  } catch (error) {
    res.status(500).json({
      type: "unexpected_state",
      code: "RBAC_LIST_FAILED",
      message:
        error instanceof Error
          ? error.message
          : "Gagal memuat daftar akun staf dan hak akses.",
    })
  }
}

interface CreateStaffBody {
  email?: unknown
  first_name?: unknown
  last_name?: unknown
  role?: unknown
}

/**
 * Super Admin only: creates a staff account and emails the activation link (staff sets their own password).
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actor = await resolveStaffActor(req, res)
  if (!actor) return

  const body = (req.body || {}) as CreateStaffBody
  try {
    const result = await createStaffAccount({
      actor,
      userModule: req.scope.resolve<IUserModuleService>(Modules.USER),
      authModule: req.scope.resolve<IAuthModuleService>(Modules.AUTH),
      adminOrigin: resolveAdminOrigin(req),
      email: body.email,
      firstName: body.first_name,
      lastName: body.last_name,
      role: body.role,
    })
    res.setHeader("Cache-Control", "no-store")
    res.status(201).json(result)
  } catch (error) {
    sendAccountError(res, error, "Gagal membuat akun staf baru.")
  }
}
