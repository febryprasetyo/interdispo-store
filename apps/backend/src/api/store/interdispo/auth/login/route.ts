import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { authenticateCustomerByIdentity, sendAccountError } from "../../../../../lib/account"

/**
 * POST /store/interdispo/auth/login
 * Authenticates a customer using either email or Indonesian WhatsApp number.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>
    const identity =
      typeof body.identity === "string"
        ? body.identity
        : typeof body.email === "string"
          ? body.email
          : ""
    const password = typeof body.password === "string" ? body.password : ""

    const result = await authenticateCustomerByIdentity({ identity, password })
    res.status(200).json(result)
  } catch (err) {
    sendAccountError(res, err, "auth:login")
  }
}
