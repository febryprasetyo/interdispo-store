import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listPointsHistory, sendAdminPointsError } from "../../../../../../../lib/loyalty"

/** GET /admin/interdispo/customers/:id/points/history?limit=&offset= — ledger with the author of each entry. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const limit = Number(req.query.limit ?? 20)
    const offset = Number(req.query.offset ?? 0)
    const page = await listPointsHistory(req.params.id ?? "", limit, offset, { includeActor: true })
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(page)
  } catch (err) {
    sendAdminPointsError(res, err, "history")
  }
}
