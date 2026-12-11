import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getAppEnvironmentInfo } from "../../../../lib/environment"
import { getUserEffectiveAccess } from "../../../../lib/rbac-store"

interface AuthContextLike {
  actor_id?: string
}

/**
 * GET /admin/interdispo/environment — hanya untuk admin yang sudah login.
 * Mengembalikan lingkungan aktif (production/sandbox) dan URL perpindahan lingkungan
 * agar URL sandbox tidak terekspos ke publik sebelum autentikasi. URL perpindahan hanya
 * dikirim ke Super Admin (switcher ada di menu logo Interdispo).
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const authContext = (req as unknown as { auth_context?: AuthContextLike })
    .auth_context
  if (!authContext?.actor_id) {
    res.status(401).json({
      type: "unauthorized",
      code: "UNAUTHORIZED",
      message: "Sesi admin diperlukan untuk mengakses informasi environment.",
    })
    return
  }

  // Pindah lingkungan hanya untuk Super Admin: staf lain tidak menerima URL lingkungan lain.
  const record = await getUserEffectiveAccess(authContext.actor_id)
  const info = getAppEnvironmentInfo()
  res.setHeader("Cache-Control", "no-store")
  res.status(200).json(
    record?.access.isSuperAdmin ? info : { ...info, switchUrls: {} }
  )
}
