import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  resolveLabelBrandLogoUrl,
  resolveLabelCourierLogoUrl,
} from "../../../../lib/checkout/shipping-label-logos"
import {
  getShippingLabelSettings,
  saveShippingLabelSettings,
  validateShippingLabelSettingsPayload,
} from "../../../../lib/checkout/shipping-label-settings-store"
import { resolveActorEmail } from "../../../cms-http"

const PREVIEW_COURIER_CODES = ["jne", "jnt", "sicepat", "gojek", "anteraja"] as const

function buildPreviewLogos() {
  return {
    brandLogoUrl: resolveLabelBrandLogoUrl(),
    courierLogos: Object.fromEntries(
      PREVIEW_COURIER_CODES.map((code) => [code, resolveLabelCourierLogoUrl(code)])
    ),
  }
}

/** GET /admin/settings/shipping-label — returns active shipping label display & masking settings. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  const settings = await getShippingLabelSettings()
  res.setHeader("Cache-Control", "no-store")
  res.status(200).json({ settings, previewLogos: buildPreviewLogos() })
}

/** PUT /admin/settings/shipping-label — validates and persists shipping label settings. */
export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const parsed = validateShippingLabelSettingsPayload(req.body)
  if (!parsed.success) {
    res.status(400).json({
      message: "Konfigurasi pengaturan label pengiriman tidak valid.",
      issues: parsed.issues,
    })
    return
  }

  const actorEmail = await resolveActorEmail(req)
  const settings = await saveShippingLabelSettings(parsed.data, actorEmail)
  res.setHeader("Cache-Control", "no-store")
  res.status(200).json({ settings })
}
