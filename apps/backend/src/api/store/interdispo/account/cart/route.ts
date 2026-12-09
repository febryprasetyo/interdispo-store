import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  getSavedCart,
  replaceSavedCart,
  requireActiveCustomerAuth,
  sendAccountError,
} from "../../../../../lib/account"

/** GET /store/interdispo/account/cart — the authenticated customer's saved cart (cross-device). */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    res.status(200).json(await getSavedCart(customerId))
  } catch (err) {
    sendAccountError(res, err, "cart:get")
  }
}

/** PUT /store/interdispo/account/cart — replaces the saved cart with `{ items: SavedCartLine[] }`. */
export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const body = (req.body ?? {}) as Record<string, unknown>
    res.status(200).json(await replaceSavedCart(customerId, body.items))
  } catch (err) {
    sendAccountError(res, err, "cart:put")
  }
}
