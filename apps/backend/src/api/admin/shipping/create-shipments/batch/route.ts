import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import {
  CheckoutError,
  createAdminShipmentForOrder,
} from "../../../../../lib/checkout"

const batchDispatchSchema = z.object({
  orderIds: z.array(z.string().trim().min(1)).min(1).max(100),
  simulateError: z.literal("insufficient_balance").optional(),
})

async function mapWithLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let index = 0
  async function worker() {
    while (index < items.length) {
      const cur = index++
      results[cur] = await fn(items[cur])
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker())
  )
  return results
}

/** POST /admin/shipping/create-shipments/batch — bulk request pickup & create Biteship waybills. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = batchDispatchSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: "orderIds wajib berisi 1 hingga 100 ID pesanan.",
    })
    return
  }

  const uniqueIds = Array.from(new Set(parsed.data.orderIds))
  const simulateError = parsed.data.simulateError
  const results = await mapWithLimit(uniqueIds, 4, async (orderId) => {
    try {
      const created = await createAdminShipmentForOrder(orderId, { simulateError })
      return { ok: true as const, orderId, shipment: created.shipment }
    } catch (err) {
      const message =
        err instanceof CheckoutError || err instanceof Error
          ? err.message
          : "Gagal membuat pengiriman."
      return { ok: false as const, orderId, message }
    }
  })

  const succeeded = results.filter((r) => r.ok)
  const failed = results
    .filter((r): r is { ok: false; orderId: string; message: string } => !r.ok)
    .map(({ orderId, message }) => ({ orderId, message }))

  res.status(200).json({
    createdCount: succeeded.length,
    failedCount: failed.length,
    failed,
  })
}
