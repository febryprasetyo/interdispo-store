import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  type MidtransWebhookBody,
  getPaymentGatewayProvider,
  processMidtransNotification,
} from "../../../lib/providers/midtrans"
import { safeError } from "../../../lib/safe-error"

/** POST /webhooks/midtrans — idempotent Midtrans Core API webhook handler. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = req.body as Partial<MidtransWebhookBody> | undefined
  if (!body || typeof body.order_id !== "string" || typeof body.transaction_status !== "string") {
    res.status(400).json({
      type: "invalid_data",
      code: "INVALID_WEBHOOK_PAYLOAD",
      message: "order_id dan transaction_status wajib ada.",
    })
    return
  }

  const payload = body as MidtransWebhookBody
  const provider = getPaymentGatewayProvider()

  if (provider.mode === "live") {
    if (!provider.verifyWebhookSignature(payload)) {
      res.status(401).json({
        type: "unauthorized",
        code: "INVALID_MIDTRANS_SIGNATURE",
        message: "Signature webhook Midtrans tidak valid.",
      })
      return
    }
  } else {
    const internalToken = process.env.MIDTRANS_MOCK_WEBHOOK_TOKEN
    if (internalToken && req.headers["x-interdispo-internal-webhook"] !== internalToken) {
      res.status(401).json({
        type: "unauthorized",
        code: "INVALID_MOCK_WEBHOOK_TOKEN",
        message: "Token internal webhook tidak valid.",
      })
      return
    }
  }

  try {
    const result = await processMidtransNotification(payload)
    if (result.notFound) {
      res.status(404).json({ ok: false, code: "ATTEMPT_NOT_FOUND", message: "Attempt tidak ditemukan." })
      return
    }
    res.status(200).json({ ok: true, idempotent: result.idempotent, status: result.status })
  } catch (error) {
    console.error("[webhooks/midtrans] processing error:", safeError(error))
    res.status(500).json({ ok: false, code: "WEBHOOK_PROCESSING_ERROR", message: "Gagal memproses webhook." })
  }
}
