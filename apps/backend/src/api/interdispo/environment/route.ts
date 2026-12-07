import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getAppEnvironmentInfo } from "../../../lib/environment"

/** GET /interdispo/environment — publik: lingkungan aktif (production/sandbox) & URL pindah lingkungan. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "no-store")
  res.status(200).json(getAppEnvironmentInfo())
}
