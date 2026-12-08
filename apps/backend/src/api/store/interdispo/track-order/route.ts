import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CheckoutError, trackOrder, validateTrackOrderInput } from "../../../../lib/checkout"
import { safeError } from "../../../../lib/safe-error"

/** POST /store/interdispo/track-order — live order, payment, and shipment tracking. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = validateTrackOrderInput(req.body)
  if (!parsed.success) {
    res.status(400).json({
      type: "invalid_data",
      code: "INVALID_TRACK_ORDER_INPUT",
      message: parsed.message,
      error: parsed.message,
    })
    return
  }

  try {
    const result = await trackOrder(parsed.data)
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (err) {
    if (err instanceof CheckoutError) {
      res.status(err.status).json({
        type: err.status === 403 ? "unauthorized" : "not_found",
        code: err.code,
        message: err.message,
        error: err.message,
      })
      return
    }
    console.error("[store/interdispo/track-order] error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "TRACK_ORDER_ERROR",
      message: "Gagal melacak pesanan.",
      error: "Gagal melacak pesanan.",
    })
  }
}
