import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getPublicStoreConfig } from "../../../../lib/cms"
import { sendCmsError } from "../../../cms-http"

/** GET /store/interdispo/store-config — public footer payment, shipping, and marketplace config. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(await getPublicStoreConfig())
  } catch (error) {
    sendCmsError(res, error, "public store config")
  }
}
