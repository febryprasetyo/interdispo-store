import * as fs from "fs"
import * as path from "path"
import type { ImportManifest } from "./types"

const PERMIT_PATTERN = /^(AKL|AKD) \d{11}$/

/**
 * Reads `<dir>/manifest.json` and checks every cross-reference before anything is written:
 * unique handles/SKUs, known categories, registered permits and existing image files.
 */
export function loadManifest(dir: string): ImportManifest {
  const file = path.join(dir, "manifest.json")
  const manifest = JSON.parse(fs.readFileSync(file, "utf8")) as ImportManifest
  const errors: string[] = []

  const categoryHandles = new Set(manifest.categories.map((c) => c.handle))
  const permitNumbers = new Set<string>()
  for (const p of manifest.permits) {
    if (!PERMIT_PATTERN.test(p.nomor_izin)) errors.push(`izin edar tidak valid: "${p.nomor_izin}"`)
    if (!p.nomor_izin.startsWith(p.jenis)) errors.push(`jenis ${p.jenis} tidak cocok dengan ${p.nomor_izin}`)
    permitNumbers.add(p.nomor_izin)
  }

  const handles = new Set<string>()
  const skus = new Set<string>()
  for (const p of manifest.products) {
    const label = p.handle || p.title
    if (handles.has(p.handle)) errors.push(`handle ganda: ${p.handle}`)
    if (skus.has(p.sku)) errors.push(`SKU ganda: ${p.sku}`)
    handles.add(p.handle)
    skus.add(p.sku)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.handle)) errors.push(`${label}: handle tidak valid`)
    if (!categoryHandles.has(p.category)) errors.push(`${label}: kategori "${p.category}" tidak ada di manifest`)
    if (!permitNumbers.has(p.metadata.nie_akd_akl)) errors.push(`${label}: izin edar ${p.metadata.nie_akd_akl} tidak ada di daftar permits`)
    if (!Number.isInteger(p.price) || p.price <= 0) errors.push(`${label}: harga tidak valid`)
    if (!(p.weight > 0)) errors.push(`${label}: berat tidak valid`)
    if (!Number.isInteger(p.stock) || p.stock < 0) errors.push(`${label}: stok tidak valid`)
    if (p.images.length === 0) errors.push(`${label}: tidak ada foto`)
    for (const img of p.images) {
      if (!fs.existsSync(path.join(dir, "images", img))) errors.push(`${label}: foto tidak ditemukan ${img}`)
    }
  }

  if (errors.length) {
    throw new Error(`Manifest tidak valid:\n - ${errors.join("\n - ")}`)
  }
  return manifest
}
