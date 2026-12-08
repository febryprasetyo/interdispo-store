import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  listCustomerOrders,
  requireActiveCustomerAuth,
  sendAccountError,
} from "../../../../../lib/account"

/** GET /store/interdispo/account/orders — lists orders belonging to the authenticated customer. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const orders = await listCustomerOrders(customerId)
    res.status(200).json({ orders })
  } catch (err) {
    sendAccountError(res, err, "orders:list")
  }
}
