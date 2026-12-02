import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveAuthenticatedCustomerId } from "../../../../lib/account"
import {
  type CreateReturnClaimInput,
  createReturnClaim,
  sendReturnsError,
} from "../../../../lib/returns"

/** POST /store/interdispo/returns — creates a return claim after verifying delivery & claim window. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = resolveAuthenticatedCustomerId(req)
    const body = (req.body ?? {}) as CreateReturnClaimInput
    const claim = await createReturnClaim(body, customerId)
    res.status(201).json({ claim })
  } catch (err) {
    sendReturnsError(res, err, "store:create")
  }
}
