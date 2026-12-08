import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listAdminCustomers, sendAdminCustomerError } from "../../../../lib/customers"

/**
 * GET /admin/interdispo/customers — lists store customers with KPI counts and filters.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : undefined
    const segment = typeof req.query.segment === "string" ? req.query.segment : undefined
    const groupId = typeof req.query.group_id === "string" ? req.query.group_id : undefined
    const limit = typeof req.query.limit === "string" ? Number(req.query.limit) : undefined
    const offset = typeof req.query.offset === "string" ? Number(req.query.offset) : undefined

    const result = await listAdminCustomers({
      q,
      segment,
      group_id: groupId,
      limit,
      offset,
    })

    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (err) {
    sendAdminCustomerError(res, err, "list")
  }
}
