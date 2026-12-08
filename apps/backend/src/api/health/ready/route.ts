import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { checkDatabase, checkRedis } from "../../../lib/observability/health"

/**
 * GET /health/ready — for uptime monitors. 200 when the database and Redis answer,
 * 503 otherwise. (`/health` only says the process is up.)
 */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  const [database, redis] = await Promise.all([checkDatabase(), checkRedis()])
  const ok = database === "ok" && redis === "ok"
  res.setHeader("Cache-Control", "no-store")
  res.status(ok ? 200 : 503).json({ status: ok ? "ok" : "fail", checks: { database, redis } })
}
