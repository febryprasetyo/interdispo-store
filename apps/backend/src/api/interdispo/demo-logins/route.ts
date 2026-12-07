import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getDemoLoginPresets } from "../../../lib/environment/demo-logins"

/** GET /interdispo/demo-logins — akun demo login cepat; selalu kosong di production. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "no-store")
  res.status(200).json({ presets: getDemoLoginPresets() })
}
