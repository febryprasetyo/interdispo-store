import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  type AdminReturnUpdateInput,
  getAdminReturnClaim,
  sendReturnsError,
  updateAdminReturnClaim,
} from "../../../../lib/returns"

/** GET /admin/returns/:id — returns a single return claim detail. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const claim = await getAdminReturnClaim(req.params.id)
    res.status(200).json({ claim })
  } catch (err) {
    sendReturnsError(res, err, "admin:get")
  }
}

/** PATCH /admin/returns/:id — approves, rejects, or marks a return claim refunded. */
export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  try {
    const actorId =
      (req as unknown as { auth_context?: { actor_id?: string } }).auth_context?.actor_id ?? null
    const body = (req.body ?? {}) as AdminReturnUpdateInput
    const claim = await updateAdminReturnClaim(req.params.id, body, actorId)
    res.status(200).json({ claim })
  } catch (err) {
    sendReturnsError(res, err, "admin:patch")
  }
}
