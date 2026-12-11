import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  type BiteshipWebhookBody,
  LiveBiteshipProvider,
  getShippingProvider,
  processBiteshipWebhook,
} from "../../../lib/providers/biteship"
import { safeError } from "../../../lib/safe-error"
import { getAppEnvironment } from "../../../lib/environment"

/** POST /webhooks/biteship — idempotent Biteship shipment status webhook handler. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = req.body as Partial<BiteshipWebhookBody> | undefined

  // Biteship sends an empty JSON body ({}) to verify the URL upon webhook installation.
  if (!body || (typeof body === "object" && Object.keys(body).length === 0)) {
    res.status(200).json({ ok: true, ping: true })
    return
  }

  const lookupKey = body.order_id ?? body.courier_waybill_id ?? body.waybill_id
  if (typeof lookupKey !== "string" || typeof body.status !== "string") {
    res.status(400).json({
      type: "invalid_data",
      code: "INVALID_WEBHOOK_PAYLOAD",
      message: "order_id (atau waybill_id) dan status wajib ada.",
    })
    return
  }

  const provider = getShippingProvider()
  if (provider instanceof LiveBiteshipProvider) {
    const headerSecret =
      (req.headers["x-biteship-signature"] as string | undefined) ??
      (req.headers["x-webhook-secret"] as string | undefined) ??
      (req.headers["authorization"] as string | undefined)

    if (!provider.verifyWebhookSecret(headerSecret)) {
      res.status(401).json({
        type: "unauthorized",
        code: "INVALID_BITESHIP_SECRET",
        message: "Secret webhook Biteship tidak valid.",
      })
      return
    }
  } else {
    // Mock webhooks carry no provider signature: never accept them in production, and require
    // the internal token whenever it is configured (sandbox).
    const internalToken = process.env.BITESHIP_MOCK_WEBHOOK_TOKEN
    const mockBlocked =
      getAppEnvironment() === "production" ||
      Boolean(internalToken && req.headers["x-interdispo-internal-webhook"] !== internalToken)
    if (mockBlocked) {
      res.status(401).json({
        type: "unauthorized",
        code: "INVALID_MOCK_WEBHOOK_TOKEN",
        message: "Token internal webhook tidak valid.",
      })
      return
    }
  }

  try {
    const result = await processBiteshipWebhook(body as BiteshipWebhookBody)
    if (result.notFound) {
      res.status(404).json({
        ok: false,
        code: "SHIPMENT_NOT_FOUND",
        message: "Data pengiriman tidak ditemukan.",
      })
      return
    }
    res.status(200).json({
      ok: true,
      idempotent: result.idempotent,
      status: result.status,
    })
  } catch (err) {
    console.error("[webhooks/biteship] processing error:", safeError(err))
    res.status(500).json({
      ok: false,
      code: "WEBHOOK_PROCESSING_ERROR",
      message: "Gagal memproses webhook Biteship.",
    })
  }
}
