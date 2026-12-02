import type { MedusaContainer } from "@medusajs/framework/types"
import { releaseExpiredOrders } from "../lib/checkout/expired-orders-service"

/**
 * Medusa v2 scheduled job (every 2 minutes) that verifies expired payment attempts
 * with Midtrans Get Status API and releases stock reservations for unpaid expired orders.
 */
export default async function releaseExpiredOrdersJob(_container: MedusaContainer): Promise<void> {
  const result = await releaseExpiredOrders({ limit: 50 })
  if (result.checkedAttempts > 0 || result.releasedCount > 0 || result.errorCount > 0) {
    console.info("[release-expired-orders]", JSON.stringify(result))
  }
}

export const config = {
  name: "release-expired-orders",
  schedule: "*/2 * * * *",
}
