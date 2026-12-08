import type { MedusaContainer } from "@medusajs/framework/types"
import { ensureWaNotificationWorker } from "../lib/notifications/queue"
import { recordWorkerHeartbeat } from "../lib/observability/health"

if (process.env.NODE_ENV !== "test" && process.env.MEDUSA_WORKER_MODE !== "server") {
  ensureWaNotificationWorker()
}

/**
 * Medusa v2 scheduled job heartbeat that ensures the BullMQ WhatsApp notification
 * worker stays active in `worker` and `shared` runtime modes, and records the
 * worker heartbeat read by GET /health/worker.
 */
export default async function waNotificationWorkerJob(_container: MedusaContainer): Promise<void> {
  ensureWaNotificationWorker()
  await recordWorkerHeartbeat()
}

export const config = {
  name: "wa-notification-worker-heartbeat",
  schedule: "* * * * *",
}
