import crypto from "crypto"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Pool } from "pg"
import { safeError } from "../../../lib/safe-error"

export interface MasterAkdRecord {
  id: string
  nomor_izin: string
  jenis: "AKD" | "AKL"
  nama_produk: string
  masa_berlaku: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

const DEFAULT_DB_URL =
  "postgres://interdispo@127.0.0.1:5436/interdispo_sandbox"

let pool: Pool | null = null

function getPool(): Pool {
  if (!pool) {
    const connectionString =
      process.env.DIRECT_DATABASE_URL ||
      process.env.DATABASE_URL ||
      DEFAULT_DB_URL
    pool = new Pool({ connectionString, max: 10 })
  }
  return pool
}

const SELECT_COLUMNS = `
  id,
  nomor_izin,
  jenis,
  nama_produk,
  TO_CHAR(masa_berlaku, 'YYYY-MM-DD') AS masa_berlaku,
  is_active,
  created_at,
  updated_at
`

function normalizeDateInput(value: unknown): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  if (typeof value !== "string") return undefined
  const trimmed = value.trim()
  if (!trimmed) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new Error("Format masa_berlaku harus YYYY-MM-DD.")
  }
  return trimmed
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const db = getPool()
    const rawQ = typeof req.query.q === "string" ? req.query.q.trim() : ""
    const activeOnly =
      req.query.active_only === "true" || req.query.active_only === "1"
    const rawJenis =
      typeof req.query.jenis === "string"
        ? req.query.jenis.trim().toUpperCase()
        : ""

    const conditions: string[] = []
    const params: unknown[] = []

    if (rawQ) {
      params.push(`%${rawQ}%`)
      const idx = params.length
      conditions.push(`(nomor_izin ILIKE $${idx} OR nama_produk ILIKE $${idx})`)
    }

    if (activeOnly) {
      conditions.push(`is_active = true`)
    }

    if (rawJenis === "AKD" || rawJenis === "AKL") {
      params.push(rawJenis)
      conditions.push(`jenis = $${params.length}`)
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : ""

    const result = await db.query<MasterAkdRecord>(
      `
      SELECT ${SELECT_COLUMNS}
      FROM app_master_akd_akl
      ${whereClause}
      ORDER BY nomor_izin ASC
      `,
      params
    )

    return res.status(200).json({
      items: result.rows,
      count: result.rows.length,
    })
  } catch (err) {
    console.error("[GET /admin/master-akd] Error:", safeError(err))
    return res.status(500).json({
      message: "Gagal memuat daftar Master Izin Edar.",
    })
  }
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>
    const nomorIzin =
      typeof body.nomor_izin === "string" ? body.nomor_izin.trim() : ""
    const rawJenis =
      typeof body.jenis === "string" ? body.jenis.trim().toUpperCase() : ""
    const namaProduk =
      typeof body.nama_produk === "string" ? body.nama_produk.trim() : ""
    const isActive =
      typeof body.is_active === "boolean" ? body.is_active : true

    if (!nomorIzin) {
      return res.status(400).json({
        message: "Nomor izin edar (nomor_izin) wajib diisi.",
      })
    }

    if (rawJenis !== "AKD" && rawJenis !== "AKL") {
      return res.status(400).json({
        message: "Jenis izin (jenis) harus bernilai 'AKD' atau 'AKL'.",
      })
    }

    if (!namaProduk) {
      return res.status(400).json({
        message: "Nama produk sesuai izin (nama_produk) wajib diisi.",
      })
    }

    let masaBerlaku: string | null = null
    try {
      const parsed = normalizeDateInput(body.masa_berlaku)
      masaBerlaku = parsed ?? null
    } catch (dateErr) {
      return res.status(400).json({
        message:
          dateErr instanceof Error
            ? dateErr.message
            : "Format tanggal masa_berlaku tidak valid.",
      })
    }

    const id = `akd_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`
    const db = getPool()

    const result = await db.query<MasterAkdRecord>(
      `
      INSERT INTO app_master_akd_akl (
        id, nomor_izin, jenis, nama_produk, masa_berlaku, is_active, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING ${SELECT_COLUMNS}
      `,
      [id, nomorIzin, rawJenis, namaProduk, masaBerlaku, isActive]
    )

    return res.status(201).json({
      item: result.rows[0],
    })
  } catch (err: unknown) {
    const pgErr = err as { code?: string }
    if (pgErr?.code === "23505") {
      return res.status(409).json({
        message: "Nomor izin edar tersebut sudah terdaftar di Master Izin Edar.",
      })
    }
    console.error("[POST /admin/master-akd] Error:", safeError(err))
    return res.status(500).json({
      message: "Gagal menambahkan nomor izin edar.",
    })
  }
}
