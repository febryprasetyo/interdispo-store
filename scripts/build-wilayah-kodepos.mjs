#!/usr/bin/env node
/**
 * Builds apps/backend/src/data/wilayah-kodepos.tsv.gz — the Indonesian administrative
 * area directory (province -> city -> district -> village + postal code + coordinates)
 * that backs checkout address input without calling the Biteship Maps API.
 *
 * Sources (pinned commits, downloaded at build time only):
 * - Names & hierarchy: cahyadsn/wilayah (MIT), Kepmendagri No 300.2.2-2138 Tahun 2025
 * - Postal codes:      cahyadsn/wilayah_kodepos (MIT)
 * - Coordinates:       sooluh/kodepos (Apache-2.0), matched per village; falls back to the
 *                      district, then city centroid when a village has no match.
 *
 * Usage: node scripts/build-wilayah-kodepos.mjs
 */
import { writeFileSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { fileURLToPath } from "node:url"
import path from "node:path"

const SOURCES = {
  wilayah:
    "https://raw.githubusercontent.com/cahyadsn/wilayah/1d4becadb3264f6616475f941a4840877c8f3661/db/wilayah.sql",
  kodepos:
    "https://raw.githubusercontent.com/cahyadsn/wilayah_kodepos/ba8497156c5cc9bcbfc527f7b8875d403eda2354/db/wilayah_kodepos.sql",
  coords:
    "https://raw.githubusercontent.com/sooluh/kodepos/dd6d45b5b203a34dbf9064232a4f19cedbd450f7/data/kodepos.json",
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const OUTPUT = path.join(ROOT, "apps/backend/src/data/wilayah-kodepos.tsv.gz")

const PROVINCE_ALIASES = { "Daerah Khusus Ibukota Jakarta": "DKI Jakarta" }

async function fetchText(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Gagal mengunduh ${url}: HTTP ${res.status}`)
  return res.text()
}

function cleanName(value) {
  return value.replace(/\s+/g, " ").replace(/[\t\r\n]/g, " ").trim()
}

function parseTuples(sql) {
  const out = new Map()
  const re = /\('([0-9.]+)',\s*'((?:[^'\\]|\\.|'')*)'\)/g
  for (const m of sql.matchAll(re)) {
    out.set(m[1], m[2].replace(/\\'/g, "'").replace(/''/g, "'"))
  }
  return out
}

function normKey(value) {
  return value
    .toLowerCase()
    .replace(/^(kabupaten|kota|kab\.|administrasi)\s+/, "")
    .replace(/[^a-z0-9]/g, "")
}

function displayProvince(name) {
  const clean = cleanName(name)
  return PROVINCE_ALIASES[clean] ?? clean
}

function displayCity(name) {
  return cleanName(name).replace(/\bAdministrasi\s+/i, "")
}

async function main() {
  console.log("Mengunduh sumber data wilayah...")
  const [wilayahSql, kodeposSql, coordsJson] = await Promise.all([
    fetchText(SOURCES.wilayah),
    fetchText(SOURCES.kodepos),
    fetchText(SOURCES.coords),
  ])
  const names = parseTuples(wilayahSql)
  const postal = parseTuples(kodeposSql)
  const coords = JSON.parse(coordsJson)

  const coordIndex = new Map()
  const districtSums = new Map()
  const citySums = new Map()
  const addSum = (map, key, r) => {
    const s = map.get(key) ?? { lat: 0, lng: 0, n: 0 }
    s.lat += r.latitude
    s.lng += r.longitude
    s.n += 1
    map.set(key, s)
  }
  for (const r of coords) {
    if (typeof r.latitude !== "number" || typeof r.longitude !== "number") continue
    const key = [normKey(r.province), normKey(r.district), normKey(r.village)].join("|")
    const list = coordIndex.get(key) ?? []
    list.push(r)
    coordIndex.set(key, list)
    addSum(districtSums, [normKey(r.province), normKey(r.district)].join("|"), r)
    addSum(citySums, [normKey(r.province), normKey(r.regency)].join("|"), r)
  }

  const rows = []
  let exact = 0
  let centroid = 0
  let none = 0
  const villageCodes = [...names.keys()].filter((k) => k.split(".").length === 4).sort()
  for (const code of villageCodes) {
    const parts = code.split(".")
    const provinceRaw = names.get(parts[0])
    const cityRaw = names.get(parts.slice(0, 2).join("."))
    const districtRaw = names.get(parts.slice(0, 3).join("."))
    const villageRaw = names.get(code)
    const postalCode = (postal.get(code) ?? "").trim()
    if (!provinceRaw || !cityRaw || !districtRaw || !villageRaw || !/^\d{5}$/.test(postalCode)) {
      continue
    }
    const provinceKey = normKey(displayProvince(provinceRaw))
    const key = [provinceKey, normKey(districtRaw), normKey(villageRaw)].join("|")
    let matches = coordIndex.get(key) ?? []
    if (matches.length > 1) {
      const byPostal = matches.filter((r) => String(r.code) === postalCode)
      if (byPostal.length > 0) matches = byPostal
    }
    let lat = ""
    let lng = ""
    if (matches.length > 0) {
      lat = matches[0].latitude.toFixed(6)
      lng = matches[0].longitude.toFixed(6)
      exact += 1
    } else {
      const s =
        districtSums.get([provinceKey, normKey(districtRaw)].join("|")) ??
        citySums.get([provinceKey, normKey(cityRaw)].join("|"))
      if (s && s.n > 0) {
        lat = (s.lat / s.n).toFixed(6)
        lng = (s.lng / s.n).toFixed(6)
        centroid += 1
      } else {
        none += 1
      }
    }
    rows.push(
      [
        code.replace(/\./g, ""),
        displayProvince(provinceRaw),
        displayCity(cityRaw),
        cleanName(districtRaw),
        cleanName(villageRaw),
        postalCode,
        lat,
        lng,
      ].join("\t")
    )
  }

  const header = "code\tprovince\tcity\tdistrict\tvillage\tpostal_code\tlatitude\tlongitude"
  const body = `${header}\n${rows.join("\n")}\n`
  writeFileSync(OUTPUT, gzipSync(Buffer.from(body, "utf8"), { level: 9 }))
  console.log(
    `Selesai: ${rows.length} kelurahan/desa -> ${path.relative(ROOT, OUTPUT)} ` +
      `(koordinat kelurahan: ${exact}, titik tengah kecamatan/kota: ${centroid}, tanpa koordinat: ${none})`
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
