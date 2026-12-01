import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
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
