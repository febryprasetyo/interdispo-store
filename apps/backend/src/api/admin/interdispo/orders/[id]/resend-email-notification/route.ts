import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import { resendOrderEmailNotification } from "../../../../../../lib/notifications/email-outbox-service"
import { NotificationOutboxError } from "../../../../../../lib/notifications/outbox-service"
import { resolveActorEmail } from "../../../../../cms-http"
import { safeError } from "../../../../../../lib/safe-error"

const resendSchema = z.object({
  event_type: z.enum(["payment_paid", "shipment_dispatched"]),
})

function getErrorType(status: number): string {
  if (status === 404) return "not_found"
  if (status === 429) return "rate_limited"
  return "invalid_request"
}

/**
 * POST /admin/interdispo/orders/:id/resend-email-notification
 * Mengirim ulang notifikasi email (payment_paid atau shipment_dispatched) secara manual.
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

    const parsed = resendSchema.safeParse(req.body ?? {})
    if (!parsed.success) {
      res.status(400).json({
        type: "invalid_request",
        code: "INVALID_EVENT_TYPE",
        message: "Jenis event email tidak valid (wajib payment_paid atau shipment_dispatched).",
      })
      return
    }

    const actorEmail = await resolveActorEmail(req).catch(() => null)
    const result = await resendOrderEmailNotification(id, parsed.data.event_type, actorEmail)
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (err) {
    if (err instanceof NotificationOutboxError) {
      res.status(err.statusCode).json({
        type: getErrorType(err.statusCode),
        code: err.code,
        message: err.message,
      })
      return
    }

    console.error("[admin/interdispo/orders/:id/resend-email-notification] POST error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "RESEND_EMAIL_NOTIFICATION_ERROR",
      message: "Gagal mengirim ulang notifikasi email.",
    })
  }
}
