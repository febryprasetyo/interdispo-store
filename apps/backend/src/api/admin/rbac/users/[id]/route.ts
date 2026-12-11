import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { IAuthModuleService, IUserModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { resolveStaffActor, sendAccountError } from "../../../../../lib/rbac-account/http"
import { deleteStaffAccount } from "../../../../../lib/rbac-account/staff-profile-service"
import type { PermissionKey } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import {
  getUserEffectiveAccess,
  RbacStoreError,
  updateUserRbacAccess,
} from "../../../../../lib/rbac-store"

interface AuthContextLike {
  actor_id?: string
}

interface PatchRbacBody {
  role?: unknown
  overrides?: Partial<Record<PermissionKey, unknown>>
  reason?: unknown
}

/**
 * Updates a staff user's role preset and permission overrides with audit logging.
 */
export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const authContext = (req as unknown as { auth_context?: AuthContextLike })
    .auth_context
  const actorId = authContext?.actor_id

  if (!actorId) {
    res.status(401).json({
      type: "unauthorized",
      code: "UNAUTHORIZED",
      message: "Sesi admin tidak valid.",
    })
    return
  }

  const actorInfo = await getUserEffectiveAccess(actorId)
  if (!actorInfo) {
    res.status(401).json({
      type: "unauthorized",
      code: "UNAUTHORIZED",
      message: "Akun aktor tidak ditemukan.",
    })
    return
  }

  const targetUserId = req.params.id
  const body = (req.body || {}) as PatchRbacBody
  const forwardedFor = req.headers["x-forwarded-for"]
  const ipAddress =
    typeof forwardedFor === "string"
      ? forwardedFor.split(",")[0].trim()
      : req.ip || null

  try {
    const updated = await updateUserRbacAccess({
      actorUserId: actorInfo.user.id,
      actorEmail: actorInfo.user.email,
      actorIsSuperAdmin: actorInfo.access.isSuperAdmin,
      targetUserId,
      role: body.role,
      overrides: body.overrides,
      reason: body.reason,
      ipAddress,
    })

    res.status(200).json(updated)
  } catch (error) {
    if (error instanceof RbacStoreError) {
      res.status(error.status).json({
        type: error.status === 403 ? "not_allowed" : "invalid_data",
        code: error.code,
        message: error.message,
      })
      return
    }
    res.status(500).json({
      type: "unexpected_state",
      code: "RBAC_UPDATE_FAILED",
      message:
        error instanceof Error
          ? error.message
          : "Gagal menyimpan perubahan hak akses.",
    })
  }
}

/**
 * Super Admin only: deletes a staff account (user + login identity removed, audit history kept).
 */
export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const actor = await resolveStaffActor(req, res)
  if (!actor) return
  const body = (req.body || {}) as { reason?: unknown }
  const query = (req.query || {}) as { reason?: unknown }
  try {
    const result = await deleteStaffAccount({
      actor,
      userModule: req.scope.resolve<IUserModuleService>(Modules.USER),
      authModule: req.scope.resolve<IAuthModuleService>(Modules.AUTH),
      targetUserId: req.params.id,
      reason: body.reason ?? query.reason,
    })
    res.status(200).json(result)
  } catch (error) {
    sendAccountError(res, error, "Gagal menghapus akun staf.")
  }
}
