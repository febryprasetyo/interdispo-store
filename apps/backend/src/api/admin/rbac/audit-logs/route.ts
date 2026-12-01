import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listRbacAuditLogs } from "../../../../lib/rbac-store"

/**
 * Lists RBAC permission change audit logs with optional target user filtering.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const targetUserId =
      typeof req.query.target_user_id === "string" &&
      req.query.target_user_id.trim()
        ? req.query.target_user_id.trim()
        : undefined
    const limit =
      typeof req.query.limit === "string" ? Number(req.query.limit) : 50
    const offset =
      typeof req.query.offset === "string" ? Number(req.query.offset) : 0

    const data = await listRbacAuditLogs({ targetUserId, limit, offset })
    res.status(200).json(data)
  } catch (error) {
    res.status(500).json({
      type: "unexpected_state",
      code: "RBAC_AUDIT_FAILED",
      message:
        error instanceof Error
          ? error.message
          : "Gagal memuat log audit hak akses.",
    })
  }
}
