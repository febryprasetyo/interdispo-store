import type { MedusaContainer } from "@medusajs/framework/types"
import { reconcilePendingPayments } from "../lib/checkout/reconciliation-service"
import { runAsJob } from "../lib/observability/request-context"

/**
 * Medusa v2 scheduled job (every 5 minutes) that reconciles pending Midtrans
 * payment attempts older than 2 minutes in case a webhook was missed or delayed.
 */
export default async function reconcilePendingPaymentsJob(
  _container: MedusaContainer
): Promise<void> {
  await runAsJob("reconcile-pending-payments", async () => {
    const result = await reconcilePendingPayments({ limit: 50, minAgeMinutes: 2 })
    if (
      result.reconciledSettled > 0 ||
      result.reconciledTerminated > 0 ||
      result.errorCount > 0
    ) {
      console.info("[reconcile-pending-payments]", JSON.stringify(result))
    }
  })
}

export const config = {
  name: "reconcile-pending-payments",
  schedule: "*/5 * * * *",
}
