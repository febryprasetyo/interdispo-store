import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  getCustomerOrderDetail,
  requireActiveCustomerAuth,
  sendAccountError,
} from "../../../../../../lib/account"

/** GET /store/interdispo/account/orders/:display_id — gets a single order detail for the customer. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const displayId = req.params.display_id
    const order = await getCustomerOrderDetail(customerId, displayId)
    res.status(200).json({ order })
  } catch (err) {
    sendAccountError(res, err, "orders:detail")
  }
}
