import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CheckoutError, simulateAdminShipmentStep } from "../../../../../lib/checkout"
import { getAppEnvironment } from "../../../../../lib/environment"
import { safeError } from "../../../../../lib/safe-error"

/** POST /admin/shipping/:id/simulate-step — advances mock shipment status via webhook pipeline. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (getAppEnvironment() === "production") {
    res.status(403).json({ type: "not_allowed", message: "Simulasi pengiriman hanya tersedia di lingkungan sandbox." })
    return
  }
  const id = req.params.id
  if (!id) {
    res.status(400).json({
      type: "invalid_data",
      code: "MISSING_SHIPMENT_ID",
      message: "id pengiriman wajib diisi.",
    })
    return
  }

  try {
    const body = (req.body ?? {}) as { status?: string }
    const result = await simulateAdminShipmentStep(id, body.status)
    res.status(200).json(result)
  } catch (err) {
    if (err instanceof CheckoutError) {
      res.status(err.status).json({
        type:
          err.status === 403
            ? "forbidden"
            : err.status === 404
              ? "not_found"
              : "invalid_data",
        code: err.code,
        message: err.message,
      })
      return
    }
    console.error("[admin/shipping/simulate-step] error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "SIMULATE_STEP_ERROR",
      message: "Gagal mensimulasikan progres pengiriman.",
    })
  }
}
