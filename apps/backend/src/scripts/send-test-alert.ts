import { configuredChannels, dispatchOpsAlert } from "../lib/observability/ops-alert-dispatch"
import { getOpsRedis } from "../lib/observability/health"

/**
 * Sends one test ops alert to every configured channel (OPS_ALERT_WA / _EMAIL / _TELEGRAM_*),
 * to check delivery after setting them up. Uses a unique key, so the cooldown never hides it.
 *
 *   Sandbox:     docker exec -w /app/apps/backend interdispo-backend npx medusa exec ./src/scripts/send-test-alert.ts
 *   Production:  docker compose -f docker-compose.prod.yml exec medusa-worker npx medusa exec ./src/scripts/send-test-alert.js
 */
export default async function sendTestAlert(): Promise<void> {
  const channels = configuredChannels()
  console.info(`[send-test-alert] configured channels: ${channels.join(", ") || "(none)"}`)
  const result = await dispatchOpsAlert({
    key: `test_${Date.now()}`,
    severity: "warning",
    title: "Tes alert operasional",
    detail: "Pesan uji dari Interdispo. Jika ini sampai, saluran alert berfungsi. Tidak perlu tindakan.",
  })
  console.info(`[send-test-alert] delivered via: ${Array.isArray(result) ? result.join(", ") || "(none)" : result}`)
  await getOpsRedis()?.quit().catch(() => undefined)
  if (channels.length > 0 && Array.isArray(result) && result.length < channels.length) {
    throw new Error("Not every configured channel accepted the test alert; see the log lines above.")
  }
}
