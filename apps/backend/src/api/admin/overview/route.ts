import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getAdminOverview } from "../../../lib/overview"

/** GET /admin/overview — live PostgreSQL KPI, trend, low-stock, and recent-orders aggregation. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const range = typeof req.query?.range === "string" ? req.query.range : undefined
    const payload = await getAdminOverview(range)
    res.status(200).json(payload)
  } catch (err) {
    console.error("[admin/overview] error:", err)
    res.status(500).json({
      type: "server_error",
      code: "OVERVIEW_AGGREGATION_ERROR",
      message: "Gagal memuat ringkasan operasional dashboard.",
      error: "Gagal memuat ringkasan operasional dashboard.",
    })
  }
}
