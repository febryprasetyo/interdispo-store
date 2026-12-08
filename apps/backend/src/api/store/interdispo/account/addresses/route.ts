import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  type AddressUpsertInput,
  createCustomerAddress,
  listCustomerAddresses,
  requireActiveCustomerAuth,
  sendAccountError,
} from "../../../../../lib/account"

/** GET /store/interdispo/account/addresses — lists customer's saved addresses. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const addresses = await listCustomerAddresses(customerId)
    res.status(200).json({ addresses })
  } catch (err) {
    sendAccountError(res, err, "addresses:get")
  }
}

/** POST /store/interdispo/account/addresses — creates a new customer address. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const result = await createCustomerAddress(
      customerId,
      (req.body ?? {}) as AddressUpsertInput
    )
    res.status(201).json(result)
  } catch (err) {
    sendAccountError(res, err, "addresses:post")
  }
}
