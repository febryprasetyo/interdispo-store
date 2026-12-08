import type { MedusaContainer } from "@medusajs/framework/types"
import { dispatchOpsAlert } from "../lib/observability/ops-alert-dispatch"
import { collectOpsAlerts } from "../lib/observability/ops-alerts"
import { runAsJob } from "../lib/observability/request-context"

/**
 * A9 business alerts (every 5 minutes, worker): payment failure spikes, webhook
 * errors, notification backlog, impossible stock states. Repeats of the same
 * alert are suppressed for OPS_ALERT_COOLDOWN_MINUTES (default 60).
 */
export default async function opsAlertsJob(_container: MedusaContainer): Promise<void> {
  if (process.env.OPS_ALERTS_DISABLED === "true") return
  await runAsJob("ops-alerts", async () => {
    const alerts = await collectOpsAlerts()
    for (const alert of alerts) {
      await dispatchOpsAlert(alert)
    }
  })
}

export const config = {
  name: "ops-alerts",
  schedule: "*/5 * * * *",
}
