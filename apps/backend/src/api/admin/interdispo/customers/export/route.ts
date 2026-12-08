import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { exportAdminCustomersCsv, sendAdminCustomerError } from "../../../../../lib/customers"

/**
 * GET /admin/interdispo/customers/export — exports filtered customers to UTF-8 BOM CSV.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : undefined
    const segment = typeof req.query.segment === "string" ? req.query.segment : undefined
    const groupId = typeof req.query.group_id === "string" ? req.query.group_id : undefined

    const csv = await exportAdminCustomersCsv({
      q,
      segment,
      group_id: groupId,
    })

    const dateTag = new Date().toISOString().slice(0, 10)
    res.setHeader("Content-Type", "text/csv; charset=utf-8")
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="pelanggan-interdispo-${dateTag}.csv"`
    )
    res.setHeader("Cache-Control", "no-store")
    res.status(200).send(csv)
  } catch (err) {
    sendAdminCustomerError(res, err, "export")
  }
}
