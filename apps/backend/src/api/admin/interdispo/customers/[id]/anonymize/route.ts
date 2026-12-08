import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { anonymizeCustomer } from "../../../../../../lib/compliance/anonymize-customer"
import { sendAdminCustomerError } from "../../../../../../lib/customers"
import { getUserEffectiveAccess } from "../../../../../../lib/rbac-store"

interface AnonymizeBody {
  confirmEmail?: string
  reason?: string
}

/**
 * POST /admin/interdispo/customers/:id/anonymize — erases a customer's personal
 * data on a UU PDP request. Orders stay for tax records; identifying fields are
 * blanked. Guarded by action.erase_customer_data. Cannot be undone.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actorId = (req as unknown as { auth_context?: { actor_id?: string } }).auth_context?.actor_id
  const actorInfo = actorId ? await getUserEffectiveAccess(actorId) : null
  if (!actorInfo) {
    res.status(401).json({ type: "unauthorized", code: "UNAUTHORIZED", message: "Akun aktor tidak ditemukan." })
    return
  }

  const forwardedFor = req.headers["x-forwarded-for"]
  const ipAddress =
    typeof forwardedFor === "string" ? forwardedFor.split(",")[0].trim() : req.ip || null
  const body = (req.body ?? {}) as AnonymizeBody

  try {
    const result = await anonymizeCustomer({
      customerId: req.params.id ?? "",
      confirmEmail: String(body.confirmEmail ?? ""),
      reason: String(body.reason ?? ""),
      actorUserId: actorInfo.user.id,
      actorEmail: actorInfo.user.email,
      ipAddress,
    })
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (err) {
    sendAdminCustomerError(res, err, "anonymize")
  }
}
