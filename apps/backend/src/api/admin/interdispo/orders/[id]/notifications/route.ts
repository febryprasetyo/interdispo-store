import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getOrderNotificationLogs } from "../../../../../../lib/notifications/outbox-service"
import { safeError } from "../../../../../../lib/safe-error"

interface HttpLikeError {
  status?: number
  code?: string
  message?: string
}

function getHttpErrorType(status: number): string {
  if (status === 404) return "not_found"
  if (status === 429) return "rate_limited"
  return "invalid_request"
}

/**
 * GET /admin/interdispo/orders/:id/notifications
 * Mengembalikan riwayat notifikasi WhatsApp untuk pesanan (mendukung order_id maupun display_id).
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const id = typeof req.params?.id === "string" ? req.params.id.trim() : ""
    if (!id) {
      res.status(400).json({
        type: "invalid_request",
        code: "INVALID_ORDER_ID",
        message: "ID pesanan wajib diisi.",
      })
      return
    }

    const result = await getOrderNotificationLogs(id)
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (err) {
    const httpErr = err as HttpLikeError | null
    if (
      httpErr &&
      typeof httpErr.status === "number" &&
      httpErr.status >= 400 &&
      httpErr.status < 500
    ) {
      res.status(httpErr.status).json({
        type: getHttpErrorType(httpErr.status),
        code: httpErr.code ?? "ADMIN_ORDER_NOTIFICATIONS_ERROR",
        message: httpErr.message ?? "Permintaan tidak valid.",
      })
      return
    }

    console.error("[admin/interdispo/orders/:id/notifications] GET error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "ADMIN_ORDER_NOTIFICATIONS_ERROR",
      message: "Gagal memuat riwayat notifikasi WhatsApp pesanan.",
    })
  }
}
