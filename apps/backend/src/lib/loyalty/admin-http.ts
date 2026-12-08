import type { MedusaResponse } from "@medusajs/framework/http"
import { safeError } from "../safe-error"
import { PointsAdjustError } from "./admin-service"

/** Sends a points error from an Admin route in the usual `{ type, code, message }` shape. */
export function sendAdminPointsError(res: MedusaResponse, err: unknown, context: string): void {
  if (err instanceof PointsAdjustError) {
    res.status(err.status).json({
      type: err.status === 404 ? "not_found" : err.status === 409 ? "conflict" : "invalid_data",
      code: err.code,
      message: err.message,
    })
    return
  }
  console.error(`[admin/interdispo/points/${context}] error:`, safeError(err))
  res.status(500).json({
    type: "server_error",
    code: "ADMIN_POINTS_INTERNAL_ERROR",
    message: "Terjadi kesalahan saat memproses Poin Dispo.",
  })
}
