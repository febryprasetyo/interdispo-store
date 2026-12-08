import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listActivePublicPromotions } from "../../../../lib/promotions"
import { safeError } from "../../../../lib/safe-error"

/** GET /store/interdispo/promotions — lists active public Medusa promotions. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    res.setHeader("Cache-Control", "no-store")
    const promotions = await listActivePublicPromotions()
    res.status(200).json({ promotions })
  } catch (error) {
    console.error("[promotions] list failed:", safeError(error))
    res.status(500).json({
      type: "unknown_error",
      code: "PROMOTIONS_FETCH_FAILED",
      message: "Gagal memuat daftar promosi.",
    })
  }
}
