import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireActiveCustomerAuth, sendAccountError } from "../../../../../lib/account"
import { getPointsSummary } from "../../../../../lib/loyalty"

/** GET /store/interdispo/account/points — Poin Dispo balance of the authenticated customer. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const summary = await getPointsSummary(customerId)
    res.status(200).json({ summary })
  } catch (err) {
    sendAccountError(res, err, "points:summary")
  }
}
