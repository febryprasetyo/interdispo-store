import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { CategoryListResponse } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { loadActiveCategories } from "../../../../lib/catalog"
import { sendCmsError } from "../../../cms-http"

/** GET /store/interdispo/categories — active categories with live SKU/variant counts. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    const body: CategoryListResponse = { categories: await loadActiveCategories() }
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(body)
  } catch (error) {
    sendCmsError(res, error, "public categories")
  }
}
