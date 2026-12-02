import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { buildPublicHomepagePayload } from "../../../../lib/cms"
import { sendCmsError } from "../../../cms-http"

/** GET /store/interdispo/homepage — CMS sections hydrated with live catalog data. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(await buildPublicHomepagePayload())
  } catch (error) {
    sendCmsError(res, error, "public homepage")
  }
}
