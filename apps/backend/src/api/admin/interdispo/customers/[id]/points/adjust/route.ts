import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  adjustCustomerPoints,
  sendAdminPointsError,
  validateAdjustInput,
} from "../../../../../../../lib/loyalty"
import { getUserEffectiveAccess } from "../../../../../../../lib/rbac-store"

/**
 * POST /admin/interdispo/customers/:id/points/adjust — manual points correction
 * `{ points, reason }`. Guarded by action.adjust_points; the ledger row records the
 * admin's email and the reason.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const actorId = (req as unknown as { auth_context?: { actor_id?: string } }).auth_context?.actor_id
  const actorInfo = actorId ? await getUserEffectiveAccess(actorId) : null
  if (!actorInfo) {
    res.status(401).json({ type: "unauthorized", code: "UNAUTHORIZED", message: "Akun aktor tidak ditemukan." })
    return
  }
  try {
    const input = validateAdjustInput(req.body)
    const points = await adjustCustomerPoints({
      customerId: req.params.id ?? "",
      points: input.points,
      reason: input.reason,
      actorEmail: actorInfo.user.email,
    })
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({ points })
  } catch (err) {
    sendAdminPointsError(res, err, "adjust")
  }
}
