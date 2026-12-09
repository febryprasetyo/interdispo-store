import type { MedusaContainer } from "@medusajs/framework/types"
import { expireDuePoints, reconcilePointsAccounts, sendExpiryReminders } from "../lib/loyalty"
import { dispatchOpsAlert } from "../lib/observability/ops-alert-dispatch"
import { runAsJob } from "../lib/observability/request-context"

/**
 * Poin Dispo expiry (hourly): expires points past `expires_at`, queues "segera hangus" reminders
 * 14 days ahead (08:00–20:00 WIB, once per customer and expiry date), and alerts ops when the
 * balance table no longer matches the ledger. Every step is idempotent.
 */
export default async function pointsExpiryJob(_container: MedusaContainer): Promise<void> {
  await runAsJob("points-expiry", async () => {
    const expired = await expireDuePoints()
    const reminders = await sendExpiryReminders()
    const check = await reconcilePointsAccounts()
    if (expired.customers > 0 || reminders.email > 0 || reminders.whatsapp > 0) {
      console.info("[points-expiry]", JSON.stringify({ expired, reminders }))
    }
    if (check.accountMismatches > 0 || check.remainingOverflows > 0) {
      await dispatchOpsAlert({
        key: "points_reconciliation",
        severity: "warning",
        title: "Saldo Poin Dispo tidak cocok dengan ledger",
        detail:
          `${check.accountMismatches} saldo pelanggan berbeda dari ledger, ` +
          `${check.remainingOverflows} baris dengan sisa poin melebihi nilainya. ` +
          `Contoh pelanggan: ${check.sampleCustomerIds.join(", ") || "-"}. ` +
          "Periksa jalur penulisan ledger sebelum memperbaiki saldo.",
      })
    }
  })
}

export const config = {
  name: "points-expiry",
  schedule: "7 * * * *",
}
