import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  type AddressUpsertInput,
  deleteCustomerAddress,
  requireActiveCustomerAuth,
  sendAccountError,
  updateCustomerAddress,
} from "../../../../../../lib/account"

/** PATCH /store/interdispo/account/addresses/:id — updates an address owned by customer. */
export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const addressId = req.params.id
    const result = await updateCustomerAddress(
      customerId,
      addressId,
      (req.body ?? {}) as AddressUpsertInput
    )
    res.status(200).json(result)
  } catch (err) {
    sendAccountError(res, err, "addresses:patch")
  }
}

/** DELETE /store/interdispo/account/addresses/:id — deletes an address owned by customer. */
export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const addressId = req.params.id
    const result = await deleteCustomerAddress(customerId, addressId)
    res.status(200).json(result)
  } catch (err) {
    sendAccountError(res, err, "addresses:delete")
  }
}
