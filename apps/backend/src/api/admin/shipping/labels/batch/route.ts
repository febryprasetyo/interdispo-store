import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import {
  buildShippingLabelsForOrders,
  markLabelsPrinted,
} from "../../../../../lib/checkout/shipping-label-service"
import { getShippingLabelSettings } from "../../../../../lib/checkout/shipping-label-settings-store"

const batchSchema = z.object({
  orderIds: z.array(z.string().trim().min(1)).min(1).max(200),
  markPrinted: z.boolean().optional().default(true),
})

/** POST /admin/shipping/labels/batch — builds up to 200 labels & marks them printed. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = batchSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: "orderIds wajib berisi 1 hingga 200 ID pesanan.",
    })
    return
  }

  const [labels, settings] = await Promise.all([
    buildShippingLabelsForOrders(parsed.data.orderIds),
    getShippingLabelSettings(),
  ])
  if (labels.length === 0) {
    res.status(404).json({
      message: "Tidak ada resi siap cetak untuk pesanan yang dipilih.",
    })
    return
  }

  if (parsed.data.markPrinted) {
    await markLabelsPrinted(labels.map((l) => l.orderId))
  }

  res.setHeader("Cache-Control", "no-store")
  res.status(200).json({ labels, settings })
}
