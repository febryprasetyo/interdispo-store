import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { buildCmsOverview, getArticleCounts } from "../../../../lib/cms"
import { sendCmsError } from "../../../cms-http"

/** GET /admin/cms/overview — per-section summary + article counts for the CMS hub. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    res.status(200).json(await buildCmsOverview(await getArticleCounts()))
  } catch (error) {
    sendCmsError(res, error, "overview")
  }
}
