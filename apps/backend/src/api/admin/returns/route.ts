import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listAdminReturnClaims, sendReturnsError } from "../../../lib/returns"

/** GET /admin/returns — lists return claims with optional status filter & search query. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const status = typeof req.query?.status === "string" ? req.query.status : undefined
    const q = typeof req.query?.q === "string" ? req.query.q : undefined
    const result = await listAdminReturnClaims({ status, q })
    res.status(200).json(result)
  } catch (err) {
    sendReturnsError(res, err, "admin:list")
  }
}
