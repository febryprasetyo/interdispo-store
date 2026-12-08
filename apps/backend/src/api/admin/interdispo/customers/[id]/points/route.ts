import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getAdminCustomerPoints, sendAdminPointsError } from "../../../../../../lib/loyalty"

/** GET /admin/interdispo/customers/:id/points — balance, pending, lifetime totals. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const points = await getAdminCustomerPoints(req.params.id ?? "")
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ points })
  } catch (err) {
    sendAdminPointsError(res, err, "summary")
  }
}
