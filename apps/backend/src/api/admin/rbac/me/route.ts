import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getUserEffectiveAccess } from "../../../../lib/rbac-store"

interface AuthContextLike {
  actor_id?: string
}

/**
 * Returns the authenticated admin user's profile and resolved effective RBAC permissions.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const authContext = (req as unknown as { auth_context?: AuthContextLike })
    .auth_context
  const actorId = authContext?.actor_id

  if (!actorId) {
    res.status(401).json({
      type: "unauthorized",
      code: "UNAUTHORIZED",
      message: "Sesi admin tidak ditemukan.",
    })
    return
  }

  const result = await getUserEffectiveAccess(actorId)
  if (!result) {
    res.status(404).json({
      type: "not_found",
      code: "USER_NOT_FOUND",
      message: "Akun admin tidak ditemukan.",
    })
    return
  }

  res.status(200).json({
    user_id: result.user.id,
    email: result.user.email,
    first_name: result.user.first_name,
    last_name: result.user.last_name,
    access: result.access,
  })
}
