import type { BiteshipAreaOption } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../../db"
import { SHIPPING_AREA_SEEDS, ensureShippingAreasSeeded } from "./area-seed"

/**
 * Local Indonesian area directory (province -> city -> district -> village + postal code),
 * backed by interdispo_shipping_areas. Used by both shipping modes so checkout address input
 * never calls the Biteship Maps API.
 */

interface AreaDbRow {
  id: string
  label: string
  city: string
  district: string
  province: string
  postal_code: string
  zone_multiplier: string | number
  instant_available: boolean
  village?: string | null
  latitude?: number | string | null
  longitude?: number | string | null
}

const AREA_COLUMNS = `id, label, city, district, province, postal_code, zone_multiplier,
  instant_available, village, latitude, longitude`

function toNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

function mapAreaRow(row: AreaDbRow): BiteshipAreaOption {
  return {
    id: row.id,
    label: row.label,
    city: row.city,
    district: row.district,
    province: row.province,
    village: row.village ?? undefined,
    postalCode: row.postal_code,
    zoneMultiplier: Number(row.zone_multiplier),
    instantAvailable: Boolean(row.instant_available),
    latitude: toNumber(row.latitude),
    longitude: toNumber(row.longitude),
  }
}

/** Free-text search; every word must match (village, district, city, province or postal code). */
export async function queryLocalShippingAreas(query: string, limit = 15): Promise<BiteshipAreaOption[]> {
  await ensureShippingAreasSeeded()
  const pool = getPgPool()
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 5)

  if (tokens.length === 0) {
    const res = await pool.query<AreaDbRow>(
      `SELECT ${AREA_COLUMNS} FROM interdispo_shipping_areas
       WHERE is_active = TRUE
       ORDER BY instant_available DESC, zone_multiplier ASC, label ASC
       LIMIT $1`,
      [limit]
    )
    return res.rows.map(mapAreaRow)
  }

  const params: unknown[] = tokens.map((t) => `%${t.replace(/[\\%_]/g, "\\$&")}%`)
  const where = tokens.map((_, i) => `LOWER(label) LIKE $${i + 1}`).join(" AND ")
  params.push(tokens.join(" "), `${tokens[0]}%`, limit)
  const n = params.length
  const res = await pool.query<AreaDbRow>(
    `SELECT ${AREA_COLUMNS} FROM interdispo_shipping_areas
     WHERE is_active = TRUE AND ${where}
     ORDER BY (postal_code = $${n - 2}) DESC,
              (LOWER(COALESCE(village, district)) LIKE $${n - 1}) DESC,
              (LOWER(district) LIKE $${n - 1}) DESC,
              label ASC
     LIMIT $${n}`,
    params
  )
  return res.rows.map(mapAreaRow)
}

export async function getShippingAreaById(areaId: string): Promise<BiteshipAreaOption | null> {
  await ensureShippingAreasSeeded()
  // Tanpa filter is_active: alamat tersimpan & pesanan lama tetap bisa di-resolve.
  const res = await getPgPool().query<AreaDbRow>(
    `SELECT ${AREA_COLUMNS} FROM interdispo_shipping_areas WHERE id = $1 LIMIT 1`,
    [areaId]
  )
  if (res.rows[0]) return mapAreaRow(res.rows[0])
  const seed = SHIPPING_AREA_SEEDS.find((s) => s.id === areaId)
  if (!seed) return null
  return {
    id: seed.id,
    label: seed.label,
    city: seed.city,
    district: seed.district,
    province: seed.province,
    postalCode: seed.postal_code,
    zoneMultiplier: seed.zone_multiplier,
    instantAvailable: seed.instant_available,
  }
}

async function distinctColumn(
  column: "province" | "city" | "district",
  filters: Array<[string, string]>
): Promise<string[]> {
  await ensureShippingAreasSeeded()
  const where = ["is_active = TRUE", ...filters.map(([col], i) => `${col} = $${i + 1}`)]
  const res = await getPgPool().query<{ value: string }>(
    `SELECT DISTINCT ${column} AS value FROM interdispo_shipping_areas
     WHERE ${where.join(" AND ")}
     ORDER BY 1`,
    filters.map(([, value]) => value)
  )
  return res.rows.map((r) => r.value)
}

export function listAreaProvinces(): Promise<string[]> {
  return distinctColumn("province", [])
}

export function listAreaCities(province: string): Promise<string[]> {
  return distinctColumn("city", [["province", province]])
}

export function listAreaDistricts(province: string, city: string): Promise<string[]> {
  return distinctColumn("district", [
    ["province", province],
    ["city", city],
  ])
}

/** All villages (each with its postal code & coordinates) in one district. */
export async function listAreaVillages(
  province: string,
  city: string,
  district: string
): Promise<BiteshipAreaOption[]> {
  await ensureShippingAreasSeeded()
  const res = await getPgPool().query<AreaDbRow>(
    `SELECT ${AREA_COLUMNS} FROM interdispo_shipping_areas
     WHERE is_active = TRUE AND province = $1 AND city = $2 AND district = $3
     ORDER BY COALESCE(village, label), postal_code`,
    [province, city, district]
  )
  return res.rows.map(mapAreaRow)
}
