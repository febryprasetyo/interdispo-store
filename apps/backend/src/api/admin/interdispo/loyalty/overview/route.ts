import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getLoyaltyOverview, sendAdminPointsError } from "../../../../../lib/loyalty"

/** GET /admin/interdispo/loyalty/overview — Poin Dispo program KPIs. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    const overview = await getLoyaltyOverview()
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ overview })
  } catch (err) {
    sendAdminPointsError(res, err, "overview")
  }
}
