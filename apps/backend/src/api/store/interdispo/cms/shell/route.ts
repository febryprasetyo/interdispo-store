import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { CmsShellPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getCmsSectionPayload, getStoreBrandingPolicies } from "../../../../../lib/cms"
import { sendCmsError } from "../../../../cms-http"

/** GET /store/interdispo/cms/shell — Top Utility Bar, CS contact, branding, nav links & business rules. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    const [bar, location, brandingPolicies] = await Promise.all([
      getCmsSectionPayload("top_utility_bar"),
      getCmsSectionPayload("store_location"),
      getStoreBrandingPolicies(),
    ])
    const payload: CmsShellPayload = {
      topUtilityBar: {
        ...bar,
        items: bar.items.filter((i) => i.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
      },
      contact: location.csCard,
      branding: brandingPolicies.branding,
      headerNavLinks: brandingPolicies.headerNavLinks
        .filter((i) => i.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      footerServiceLinks: brandingPolicies.footerServiceLinks
        .filter((i) => i.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      footerInfoLinks: brandingPolicies.footerInfoLinks
        .filter((i) => i.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      businessRules: brandingPolicies.businessRules,
    }
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(payload)
  } catch (error) {
    sendCmsError(res, error, "public shell")
  }
}
