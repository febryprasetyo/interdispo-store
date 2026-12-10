import * as crypto from "crypto"
import { getPgPool } from "../db"
import type { ImportLog, ImportPermit } from "./types"

/**
 * Registers the manifest permits in Master Izin Edar (`app_master_akd_akl`). Existing numbers are
 * never modified, so data edited in Admin (expiry date, active flag) is kept.
 */
export async function upsertPermits(permits: ImportPermit[], apply: boolean, log: ImportLog): Promise<void> {
  const db = getPgPool()
  const { rows } = await db.query<{ nomor_izin: string }>(
    `SELECT nomor_izin FROM app_master_akd_akl WHERE nomor_izin = ANY($1::text[])`,
    [permits.map((p) => p.nomor_izin)]
  )
  const existing = new Set(rows.map((r) => r.nomor_izin))

  for (const p of permits) {
    if (existing.has(p.nomor_izin)) {
      log("izin-edar", `${p.nomor_izin}: sudah ada`)
      continue
    }
    log("izin-edar", `${p.nomor_izin}: BARU (${p.nama_produk})`)
    if (!apply) continue
    const id = `akd_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`
    await db.query(
      `INSERT INTO app_master_akd_akl (id, nomor_izin, jenis, nama_produk, masa_berlaku, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NULL, TRUE, NOW(), NOW())
       ON CONFLICT (nomor_izin) DO NOTHING`,
      [id, p.nomor_izin, p.jenis, p.nama_produk]
    )
  }
}
