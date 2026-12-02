import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { buildPublicStoreSettingsPayload } from "../../../../lib/cms"
import { sendCmsError } from "../../../cms-http"

/** GET /store/interdispo/store-settings — public business rules, policies, edukasi & active channels. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(await buildPublicStoreSettingsPayload())
  } catch (error) {
    sendCmsError(res, error, "public store settings")
  }
}
