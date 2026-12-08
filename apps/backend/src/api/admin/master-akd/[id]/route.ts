import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Pool } from "pg"
import { safeError } from "../../../../lib/safe-error"

interface MasterAkdRecord {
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

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const id = req.params.id?.trim()
    if (!id) {
      return res.status(400).json({ message: "Parameter ID wajib diisi." })
    }

    const db = getPool()
    const result = await db.query<MasterAkdRecord>(
      `SELECT ${SELECT_COLUMNS} FROM app_master_akd_akl WHERE id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Data izin edar tidak ditemukan." })
    }

    return res.status(200).json({ item: result.rows[0] })
  } catch (err) {
    console.error("[GET /admin/master-akd/:id] Error:", safeError(err))
    return res.status(500).json({ message: "Gagal memuat detail izin edar." })
  }
}

export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  try {
    const id = req.params.id?.trim()
    if (!id) {
      return res.status(400).json({ message: "Parameter ID wajib diisi." })
    }

    const body = (req.body ?? {}) as Record<string, unknown>
    const updates: string[] = []
    const params: unknown[] = []

    if (body.nomor_izin !== undefined) {
      const nomorIzin =
        typeof body.nomor_izin === "string" ? body.nomor_izin.trim() : ""
      if (!nomorIzin) {
        return res
          .status(400)
          .json({ message: "Nomor izin edar (nomor_izin) tidak boleh kosong." })
      }
      params.push(nomorIzin)
      updates.push(`nomor_izin = $${params.length}`)
    }

    if (body.jenis !== undefined) {
      const jenis =
        typeof body.jenis === "string" ? body.jenis.trim().toUpperCase() : ""
      if (jenis !== "AKD" && jenis !== "AKL") {
        return res
          .status(400)
          .json({ message: "Jenis izin (jenis) harus 'AKD' atau 'AKL'." })
      }
      params.push(jenis)
      updates.push(`jenis = $${params.length}`)
    }

    if (body.nama_produk !== undefined) {
      const namaProduk =
        typeof body.nama_produk === "string" ? body.nama_produk.trim() : ""
      if (!namaProduk) {
        return res
          .status(400)
          .json({ message: "Nama produk (nama_produk) tidak boleh kosong." })
      }
      params.push(namaProduk)
      updates.push(`nama_produk = $${params.length}`)
    }

    if (body.masa_berlaku !== undefined) {
      if (body.masa_berlaku === null || body.masa_berlaku === "") {
        params.push(null)
        updates.push(`masa_berlaku = $${params.length}`)
      } else if (
        typeof body.masa_berlaku === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(body.masa_berlaku.trim())
      ) {
        params.push(body.masa_berlaku.trim())
        updates.push(`masa_berlaku = $${params.length}`)
      } else {
        return res
          .status(400)
          .json({ message: "Format masa_berlaku harus YYYY-MM-DD." })
      }
    }

    if (body.is_active !== undefined) {
      if (typeof body.is_active !== "boolean") {
        return res
          .status(400)
          .json({ message: "Status is_active harus berupa boolean." })
      }
      params.push(body.is_active)
      updates.push(`is_active = $${params.length}`)
    }

    if (updates.length === 0) {
      return res
        .status(400)
        .json({ message: "Tidak ada field yang dikirim untuk diperbarui." })
    }

    updates.push(`updated_at = NOW()`)
    params.push(id)

    const db = getPool()
    const result = await db.query<MasterAkdRecord>(
      `
      UPDATE app_master_akd_akl
      SET ${updates.join(", ")}
      WHERE id = $${params.length}
      RETURNING ${SELECT_COLUMNS}
      `,
      params
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Data izin edar tidak ditemukan." })
    }

    return res.status(200).json({ item: result.rows[0] })
  } catch (err: unknown) {
    const pgErr = err as { code?: string }
    if (pgErr?.code === "23505") {
      return res.status(409).json({
        message: "Nomor izin edar tersebut sudah digunakan oleh data lain.",
      })
    }
    console.error("[PUT /admin/master-akd/:id] Error:", safeError(err))
    return res.status(500).json({
      message: "Gagal memperbarui data izin edar.",
    })
  }
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  try {
    const id = req.params.id?.trim()
    if (!id) {
      return res.status(400).json({ message: "Parameter ID wajib diisi." })
    }

    const db = getPool()
    const result = await db.query<{ id: string }>(
      `DELETE FROM app_master_akd_akl WHERE id = $1 RETURNING id`,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Data izin edar tidak ditemukan." })
    }

    return res.status(200).json({
      id: result.rows[0].id,
      deleted: true,
    })
  } catch (err) {
    console.error("[DELETE /admin/master-akd/:id] Error:", safeError(err))
    return res.status(500).json({
      message: "Gagal menghapus data izin edar.",
    })
  }
}
