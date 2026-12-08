import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getShippingMode, getShippingProvider } from "../../../../../lib/providers/biteship"
import { safeError } from "../../../../../lib/safe-error"

/** GET /store/interdispo/shipping/areas?q= — searches shipping destination areas. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : ""
    const provider = getShippingProvider()
    const areas = await provider.searchAreas(q)
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({
      areas,
      shippingMode: getShippingMode(),
    })
  } catch (err) {
    console.error("[store/interdispo/shipping/areas] error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "SHIPPING_AREAS_ERROR",
      message: "Gagal memuat daftar area pengiriman.",
    })
  }
}
