import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireActiveCustomerAuth, sendAccountError } from "../../../../../../lib/account"
import { listPointsHistory } from "../../../../../../lib/loyalty"

/** GET /store/interdispo/account/points/history?limit=&offset= — newest-first points ledger. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const limit = Number(req.query.limit ?? 20)
    const offset = Number(req.query.offset ?? 0)
    const page = await listPointsHistory(customerId, limit, offset)
    res.status(200).json(page)
  } catch (err) {
    sendAccountError(res, err, "points:history")
  }
}
