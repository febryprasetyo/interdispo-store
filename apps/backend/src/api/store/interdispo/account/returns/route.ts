import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  listCustomerReturnClaims,
  requireActiveCustomerAuth,
  sendAccountError,
} from "../../../../../lib/account"

/**
 * GET /store/interdispo/account/returns
 * Lists the customer's return claims and delivered orders still eligible for return claims.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const result = await listCustomerReturnClaims(customerId)
    res.status(200).json(result)
  } catch (err) {
    sendAccountError(res, err, "returns:get")
  }
}
