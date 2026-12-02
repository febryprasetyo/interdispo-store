import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resendGuestPaymentConfirmation } from "../../../../../../lib/notifications/outbox-service"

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
 * POST /admin/interdispo/orders/:id/resend-wa-confirmation
 * Mengantrekan ulang konfirmasi WhatsApp untuk pesanan guest yang sudah settlement.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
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

    const actorId =
      (req as unknown as { auth_context?: { actor_id?: string } }).auth_context
        ?.actor_id ?? null

    const result = await resendGuestPaymentConfirmation(id, actorId)
    res.setHeader("Cache-Control", "no-store")
    res.status(202).json(result)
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
        code: httpErr.code ?? "RESEND_WA_CONFIRMATION_ERROR",
        message: httpErr.message ?? "Gagal mengantrekan ulang konfirmasi WhatsApp.",
      })
      return
    }

    console.error(
      "[admin/interdispo/orders/:id/resend-wa-confirmation] POST error:",
      err
    )
    res.status(500).json({
      type: "server_error",
      code: "RESEND_WA_CONFIRMATION_ERROR",
      message: "Gagal mengantrekan ulang konfirmasi WhatsApp.",
    })
  }
}
