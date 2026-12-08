import fs from "node:fs"
import path from "node:path"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { safeError } from "../../../../lib/safe-error"

type RegionTree = Record<string, Record<string, string[]>>

let cachedRegions: RegionTree | null = null

function loadRegions(): RegionTree {
  if (cachedRegions) return cachedRegions
  const filePath = path.resolve(
    process.cwd(),
    "src/data/indonesia-regions.json"
  )
  const fallbackPath = path.resolve(
    process.cwd(),
    "apps/backend/src/data/indonesia-regions.json"
  )
  const target = fs.existsSync(filePath) ? filePath : fallbackPath
  const raw = fs.readFileSync(target, "utf8")
  cachedRegions = JSON.parse(raw) as RegionTree
  return cachedRegions
}

/**
 * GET /store/interdispo/regions
 * - No query: returns { provinces }
 * - ?province=X: returns { cities }
 * - ?province=X&city=Y: returns { districts }
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const regions = loadRegions()
    const province =
      typeof req.query.province === "string" ? req.query.province.trim() : ""
    const city = typeof req.query.city === "string" ? req.query.city.trim() : ""

    res.setHeader("Cache-Control", "public, max-age=86400")

    if (!province) {
      res.status(200).json({ provinces: Object.keys(regions) })
      return
    }

    const provinceEntry = regions[province]
    if (!provinceEntry) {
      res.status(200).json({ cities: [], districts: [] })
      return
    }

    if (!city) {
      res.status(200).json({ cities: Object.keys(provinceEntry) })
      return
    }

    const districts = provinceEntry[city] ?? []
    res.status(200).json({ districts })
  } catch (error) {
    console.error("[store/interdispo/regions] error:", safeError(error))
    res.status(500).json({
      type: "server_error",
      code: "REGIONS_LOAD_FAILED",
      message: "Gagal memuat daftar wilayah Indonesia.",
    })
  }
}
