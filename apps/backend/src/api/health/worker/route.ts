import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { checkWorker } from "../../../lib/observability/health"

/**
 * GET /health/worker — for uptime monitors. 503 when the background worker
 * (payment reconciliation, order expiry, notifications, ops alerts) has not
 * sent a heartbeat for 5 minutes.
 */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  const worker = await checkWorker()
  res.setHeader("Cache-Control", "no-store")
  res.status(worker.status === "ok" ? 200 : 503).json({
    status: worker.status,
    last_heartbeat_seconds_ago: worker.lastSeenSecondsAgo,
  })
}
