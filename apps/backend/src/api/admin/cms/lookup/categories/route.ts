import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadActiveCategories } from "../../../../../lib/cms"
import { sendCmsError } from "../../../../cms-http"

/** GET /admin/cms/lookup/categories — active categories for CMS pickers (module.storefront_cms). */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    res.status(200).json({ categories: await loadActiveCategories() })
  } catch (error) {
    sendCmsError(res, error, "lookup categories")
  }
}
