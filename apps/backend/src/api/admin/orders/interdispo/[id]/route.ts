import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CheckoutError, getAdminInterdispoOrderById } from "../../../../../lib/checkout"
import { safeError } from "../../../../../lib/safe-error"

/** GET /admin/orders/interdispo/:id — fetches Interdispo payment & shipping detail by order_id or display_id. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const id = typeof req.params?.id === "string" ? req.params.id : ""
    const order = await getAdminInterdispoOrderById(id)

    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ order })
  } catch (err) {
    if (err instanceof CheckoutError) {
      res.status(err.status).json({
        type: err.status === 404 ? "not_found" : "invalid_request",
        code: err.code,
        message: err.message,
      })
      return
    }
    console.error("[admin/orders/interdispo/:id] GET error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "ADMIN_ORDER_DETAIL_ERROR",
      message: "Gagal memuat detail pesanan toko.",
    })
  }
}
