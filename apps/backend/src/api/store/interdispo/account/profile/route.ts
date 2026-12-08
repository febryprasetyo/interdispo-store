import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  getCustomerProfile,
  requireActiveCustomerAuth,
  sendAccountError,
  updateCustomerProfile,
} from "../../../../../lib/account"

/** GET /store/interdispo/account/profile — reads authenticated customer profile + addresses. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const profile = await getCustomerProfile(customerId)
    res.status(200).json({ profile })
  } catch (err) {
    sendAccountError(res, err, "profile:get")
  }
}

/** PATCH /store/interdispo/account/profile — updates authenticated customer profile. */
export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const body = (req.body ?? {}) as Record<string, unknown>
    const profile = await updateCustomerProfile(customerId, {
      first_name: body.first_name as string | null | undefined,
      last_name: body.last_name as string | null | undefined,
      phone: body.phone as string | null | undefined,
      email: typeof body.email === "string" ? body.email : undefined,
      company_name: body.company_name as string | null | undefined,
      metadata:
        body.metadata && typeof body.metadata === "object"
          ? (body.metadata as Record<string, unknown>)
          : undefined,
    })
    res.status(200).json({ profile })
  } catch (err) {
    sendAccountError(res, err, "profile:patch")
  }
}
