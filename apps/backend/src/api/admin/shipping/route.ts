import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listAdminShipments } from "../../../lib/checkout"
import { safeError } from "../../../lib/safe-error"

/** GET /admin/shipping — lists paid orders awaiting resi and existing Biteship shipments. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined
    const q = typeof req.query.q === "string" ? req.query.q : undefined
    const result = await listAdminShipments({ status, q })
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (err) {
    console.error("[admin/shipping] GET error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "ADMIN_SHIPPING_LIST_ERROR",
      message: "Gagal memuat daftar pengiriman.",
    })
  }
}
