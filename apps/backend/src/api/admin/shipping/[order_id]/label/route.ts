import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { buildShippingLabelsForOrders } from "../../../../../lib/checkout/shipping-label-service"
import { getShippingLabelSettings } from "../../../../../lib/checkout/shipping-label-settings-store"

/** GET /admin/shipping/:order_id/label — returns single custom Interdispo shipping label payload. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const orderId = (req.params?.order_id ?? "").trim()
  if (!orderId) {
    res.status(400).json({ message: "order_id wajib diisi." })
    return
  }

  const [labels, settings] = await Promise.all([
    buildShippingLabelsForOrders([orderId]),
    getShippingLabelSettings(),
  ])
  if (labels.length === 0) {
    res.status(404).json({ message: "Data pengiriman tidak ditemukan." })
    return
  }

  res.setHeader("Cache-Control", "no-store")
  res.status(200).json({ label: labels[0], settings })
}
