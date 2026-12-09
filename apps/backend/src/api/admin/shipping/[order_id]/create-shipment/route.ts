import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CheckoutError, createAdminShipmentForOrder } from "../../../../../lib/checkout"
import { safeError } from "../../../../../lib/safe-error"

/** POST /admin/shipping/:order_id/create-shipment — creates Biteship shipment & waybill. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const orderId = req.params.order_id
  if (!orderId) {
    res.status(400).json({
      type: "invalid_data",
      code: "MISSING_ORDER_ID",
      message: "order_id wajib diisi.",
    })
    return
  }

  try {
    const body = (req.body ?? {}) as {
      courierCode?: string
      courierServiceCode?: string
      note?: string
      simulateError?: "insufficient_balance"
    }
    const result = await createAdminShipmentForOrder(orderId, {
      courierCode: body.courierCode,
      courierServiceCode: body.courierServiceCode,
      note: body.note,
      simulateError:
        body.simulateError === "insufficient_balance" ? "insufficient_balance" : undefined,
    })
    res.status(201).json(result)
  } catch (err) {
    if (err instanceof CheckoutError) {
      const errorType =
        err.status === 402
          ? "payment_required"
          : err.status === 409
            ? "conflict"
            : err.status === 404
              ? "not_found"
              : "invalid_data"
      res.status(err.status).json({
        type: errorType,
        code: err.code,
        message: err.message,
      })
      return
    }
    console.error("[admin/shipping/create-shipment] error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "CREATE_SHIPMENT_ERROR",
      message: "Gagal membuat resi pengiriman.",
    })
  }
}
