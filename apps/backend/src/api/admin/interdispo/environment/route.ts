import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getAppEnvironmentInfo } from "../../../../lib/environment"

interface AuthContextLike {
  actor_id?: string
}

/**
 * GET /admin/interdispo/environment — hanya untuk admin yang sudah login.
 * Mengembalikan lingkungan aktif (production/sandbox) dan URL perpindahan lingkungan
 * agar URL sandbox tidak terekspos ke publik sebelum autentikasi.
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

  res.setHeader("Cache-Control", "no-store")
  res.status(200).json(getAppEnvironmentInfo())
}
