import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listAdminInterdispoOrders } from "../../../../lib/checkout"
import { safeError } from "../../../../lib/safe-error"

/** GET /admin/orders/interdispo — lists store orders with real payment & shipping status. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : undefined
    const paymentStatus =
      typeof req.query.payment_status === "string" ? req.query.payment_status : undefined

    const result = await listAdminInterdispoOrders({
      q,
      payment_status: paymentStatus,
    })

    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (err) {
    console.error("[admin/orders/interdispo] GET error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "ADMIN_ORDERS_LIST_ERROR",
      message: "Gagal memuat daftar pesanan toko.",
    })
  }
}
