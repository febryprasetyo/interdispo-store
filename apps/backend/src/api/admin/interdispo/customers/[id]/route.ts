import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminCustomerUpdateInput } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import {
  getAdminCustomerDetail,
  sendAdminCustomerError,
  updateAdminCustomer,
} from "../../../../../lib/customers"
import { getUserEffectiveAccess } from "../../../../../lib/rbac-store"

interface AuthContextLike {
  actor_id?: string
}

/**
 * GET /admin/interdispo/customers/:id — returns detailed customer profile, addresses, orders, and return claims.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customer = await getAdminCustomerDetail(req.params.id ?? "")
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ customer })
  } catch (err) {
    sendAdminCustomerError(res, err, "detail")
  }
}

/**
 * PATCH /admin/interdispo/customers/:id — updates customer profile, internal notes, status, and groups.
 */
export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  try {
    const authContext = (req as unknown as { auth_context?: AuthContextLike }).auth_context
    const actorId = authContext?.actor_id
    let actorEmail = "admin"
    if (actorId) {
      const actorInfo = await getUserEffectiveAccess(actorId)
      if (actorInfo?.user.email) {
        actorEmail = actorInfo.user.email
      }
    }

    const body = (req.body ?? {}) as AdminCustomerUpdateInput
    const customer = await updateAdminCustomer(req.params.id ?? "", body, actorEmail)

    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ customer })
  } catch (err) {
    sendAdminCustomerError(res, err, "update")
  }
}
