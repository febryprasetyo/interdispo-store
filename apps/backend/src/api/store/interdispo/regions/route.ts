import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  listAreaCities,
  listAreaDistricts,
  listAreaProvinces,
  listAreaVillages,
} from "../../../../lib/providers/biteship"
import { safeError } from "../../../../lib/safe-error"

function readParam(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 120) : ""
}

/**
 * GET /store/interdispo/regions — direktori wilayah lokal (Kemendagri 2025), tanpa Biteship.
 * - No query: { provinces }
 * - ?province=X: { cities }
 * - ?province=X&city=Y: { districts }
 * - ?province=X&city=Y&district=Z: { areas } (kelurahan/desa + kode pos + koordinat)
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const province = readParam(req.query.province)
    const city = readParam(req.query.city)
    const district = readParam(req.query.district)

    res.setHeader("Cache-Control", "public, max-age=86400")

    if (!province) {
      res.status(200).json({ provinces: await listAreaProvinces() })
      return
    }
    if (!city) {
      res.status(200).json({ cities: await listAreaCities(province) })
      return
    }
    if (!district) {
      res.status(200).json({ districts: await listAreaDistricts(province, city) })
      return
    }
    res.status(200).json({ areas: await listAreaVillages(province, city, district) })
  } catch (error) {
    console.error("[store/interdispo/regions] error:", safeError(error))
    res.status(500).json({
      type: "server_error",
      code: "REGIONS_LOAD_FAILED",
      message: "Gagal memuat daftar wilayah Indonesia.",
    })
  }
}
