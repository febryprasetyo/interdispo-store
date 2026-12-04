import type { MedusaContainer } from "@medusajs/framework/types"
import { ensureEmailNotificationWorker } from "../lib/notifications/email-queue"

if (process.env.NODE_ENV !== "test" && process.env.MEDUSA_WORKER_MODE !== "server") {
  ensureEmailNotificationWorker()
}

/**
 * Medusa v2 scheduled job heartbeat that ensures the BullMQ Email notification
 * worker stays active in `worker` and `shared` runtime modes.
 */
export default async function emailNotificationWorkerHeartbeat(_container: MedusaContainer) {
  ensureEmailNotificationWorker()
}

export const config = {
  name: "email-notification-worker-heartbeat",
  schedule: "*/5 * * * *",
}
