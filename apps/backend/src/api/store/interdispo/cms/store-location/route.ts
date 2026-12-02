import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getCmsSectionPayload } from "../../../../../lib/cms"
import { sendCmsError } from "../../../../cms-http"

/** GET /store/interdispo/cms/store-location */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    const location = await getCmsSectionPayload("store_location")
    location.guaranteesSection.items.sort((a, b) => a.sortOrder - b.sortOrder)
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(location)
  } catch (error) {
    sendCmsError(res, error, "public store location")
  }
}
