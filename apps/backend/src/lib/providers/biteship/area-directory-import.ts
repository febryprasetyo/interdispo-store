import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { gunzipSync } from "node:zlib"

/** Minimal pg client surface (pg.Client or pg.PoolClient). */
export interface SqlClient {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }>
}

export const AREA_DATASET_NAME = "shipping_areas_kemendagri"
const BATCH_SIZE = 2000

const JABODETABEK_INSTANT: Record<string, number> = {
  "3171": 1.0, "3172": 1.0, "3173": 1.0, "3174": 1.0, "3175": 1.0,
  "3216": 1.1, "3275": 1.1, "3276": 1.1, "3603": 1.1, "3671": 1.1, "3674": 1.1,
  "3201": 1.15, "3271": 1.15,
}

/** Mock-mode tariff multiplier & instant courier availability, derived from the region code. */
export function zoneForRegionCode(code: string): { zone: number; instant: boolean } {
  const cityZone = JABODETABEK_INSTANT[code.slice(0, 4)]
  if (cityZone !== undefined) return { zone: cityZone, instant: true }
  const p = Number(code.slice(0, 2))
  if (p === 31 || (p >= 32 && p <= 36)) return { zone: 1.3, instant: false }
  if ((p >= 11 && p <= 21) || (p >= 51 && p <= 53)) return { zone: 1.6, instant: false }
  if (p >= 61 && p <= 65) return { zone: 1.8, instant: false }
  if (p >= 71 && p <= 76) return { zone: 1.9, instant: false }
  if (p === 81 || p === 82) return { zone: 2.2, instant: false }
  return { zone: 2.5, instant: false }
}

export function resolveAreaDatasetPath(baseDir: string): string | null {
  const candidates = [
    path.resolve(baseDir, "../data/wilayah-kodepos.tsv.gz"),
    path.resolve(process.cwd(), "src/data/wilayah-kodepos.tsv.gz"),
  ]
  return candidates.find((p) => fs.existsSync(p)) ?? null
}

interface ParsedArea {
  id: string
  label: string
  province: string
  city: string
  district: string
  village: string
  postal: string
  lat: number | null
  lng: number | null
  zone: number
  instant: boolean
}

function parseDataset(buffer: Buffer): ParsedArea[] {
  const lines = gunzipSync(buffer).toString("utf8").split("\n")
  const out: ParsedArea[] = []
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue
    const [code, province, city, district, village, postal, lat, lng] = line.split("\t")
    if (!/^\d{10}$/.test(code) || !/^\d{5}$/.test(postal)) continue
    const { zone, instant } = zoneForRegionCode(code)
    out.push({
      id: `idw_${code}`,
      label: `${village}, ${district}, ${city}, ${province} ${postal}`,
      province,
      city,
      district,
      village,
      postal,
      lat: lat ? Number(lat) : null,
      lng: lng ? Number(lng) : null,
      zone,
      instant,
    })
  }
  return out
}

/**
 * Imports the village-level area directory into interdispo_shipping_areas when the bundled
 * dataset version differs from the last import. Idempotent; runs inside one transaction.
 */
export async function importAreaDirectory(
  client: SqlClient,
  datasetPath: string,
  log: (msg: string) => void = console.log
): Promise<{ imported: boolean; rows: number; version: string }> {
  const buffer = fs.readFileSync(datasetPath)
  const version = createHash("sha256").update(buffer).digest("hex").slice(0, 16)

  const current = await client.query(
    `SELECT version FROM interdispo_dataset_versions WHERE name = $1`,
    [AREA_DATASET_NAME]
  )
  if (current.rows[0]?.version === version) {
    log(`Direktori wilayah sudah versi ${version}, impor dilewati.`)
    return { imported: false, rows: 0, version }
  }

  const rows = parseDataset(buffer)
  if (rows.length < 50_000) {
    throw new Error(`Dataset wilayah tidak lengkap (${rows.length} baris).`)
  }

  await client.query("BEGIN")
  try {
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const b = rows.slice(i, i + BATCH_SIZE)
      await client.query(
        `INSERT INTO interdispo_shipping_areas
           (id, label, province, city, district, village, postal_code, latitude, longitude,
            zone_multiplier, instant_available, is_active, dataset_version)
         SELECT *, TRUE, $12::text FROM unnest(
           $1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[],
           $8::float8[], $9::float8[], $10::numeric[], $11::boolean[])
         ON CONFLICT (id) DO UPDATE SET
           label = EXCLUDED.label, province = EXCLUDED.province, city = EXCLUDED.city,
           district = EXCLUDED.district, village = EXCLUDED.village,
           postal_code = EXCLUDED.postal_code, latitude = EXCLUDED.latitude,
           longitude = EXCLUDED.longitude, zone_multiplier = EXCLUDED.zone_multiplier,
           instant_available = EXCLUDED.instant_available, is_active = TRUE,
           dataset_version = EXCLUDED.dataset_version`,
        [
          b.map((r) => r.id), b.map((r) => r.label), b.map((r) => r.province),
          b.map((r) => r.city), b.map((r) => r.district), b.map((r) => r.village),
          b.map((r) => r.postal), b.map((r) => r.lat), b.map((r) => r.lng),
          b.map((r) => r.zone), b.map((r) => r.instant), version,
        ]
      )
    }
    // Contoh area lama (tanpa kelurahan) & baris dari versi dataset sebelumnya tidak lagi
    // ditawarkan; ID-nya tetap ada agar alamat/pesanan lama masih bisa di-resolve.
    await client.query(
      `UPDATE interdispo_shipping_areas SET is_active = FALSE
       WHERE is_active = TRUE AND (village IS NULL OR dataset_version IS DISTINCT FROM $1)`,
      [version]
    )
    await client.query(
      `INSERT INTO interdispo_dataset_versions (name, version, row_count, imported_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (name) DO UPDATE SET version = $2, row_count = $3, imported_at = NOW()`,
      [AREA_DATASET_NAME, version, rows.length]
    )
    await client.query("COMMIT")
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  }
  log(`Direktori wilayah diimpor: ${rows.length} kelurahan/desa (versi ${version}).`)
  return { imported: true, rows: rows.length, version }
}
