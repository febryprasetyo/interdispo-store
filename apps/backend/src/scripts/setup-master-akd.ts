import crypto from "crypto"
import * as dotenv from "dotenv"
import { Client } from "pg"

dotenv.config()

const DEFAULT_DB_URL =
  "postgres://interdispo:915d9a019bb69333d823a421a85546e4@127.0.0.1:5436/bmhp_ecommerce"

async function setupMasterAkd() {
  const connectionString =
    process.env.DIRECT_DATABASE_URL ||
    process.env.DATABASE_URL ||
    DEFAULT_DB_URL

  console.log("Connecting to PostgreSQL to setup app_master_akd_akl...")
  const client = new Client({ connectionString })
  await client.connect()

  try {
    await client.query("BEGIN")

    // 1. Create app_master_akd_akl table if not exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS app_master_akd_akl (
        id TEXT PRIMARY KEY,
        nomor_izin TEXT UNIQUE NOT NULL,
        jenis TEXT NOT NULL CHECK (jenis IN ('AKD', 'AKL')),
        nama_produk TEXT NOT NULL,
        masa_berlaku DATE,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `)

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_app_master_akd_akl_jenis
      ON app_master_akd_akl (jenis);
    `)

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_app_master_akd_akl_is_active
      ON app_master_akd_akl (is_active);
    `)

    // 2. Auto-seed from distinct product.metadata->>'nie_akd_akl' + title
    const existingProducts = await client.query<{
      nomor_izin: string
      nama_produk: string
    }>(`
      SELECT DISTINCT ON (TRIM(metadata->>'nie_akd_akl'))
        TRIM(metadata->>'nie_akd_akl') AS nomor_izin,
        TRIM(title) AS nama_produk
      FROM product
      WHERE deleted_at IS NULL
        AND metadata IS NOT NULL
        AND metadata->>'nie_akd_akl' IS NOT NULL
        AND TRIM(metadata->>'nie_akd_akl') <> ''
      ORDER BY TRIM(metadata->>'nie_akd_akl'), created_at ASC
    `)

    let insertedCount = 0
    for (const row of existingProducts.rows) {
      const nomorIzin = row.nomor_izin.trim()
      const jenis: "AKD" | "AKL" = nomorIzin.toUpperCase().startsWith("AKL")
        ? "AKL"
        : "AKD"
      const namaProduk = row.nama_produk || nomorIzin
      const id = `akd_${crypto.randomBytes(8).toString("hex")}`

      const res = await client.query(
        `
        INSERT INTO app_master_akd_akl (id, nomor_izin, jenis, nama_produk, masa_berlaku, is_active, created_at, updated_at)
        VALUES ($1, $2, $3, $4, NULL, true, NOW(), NOW())
        ON CONFLICT (nomor_izin) DO NOTHING
        RETURNING id
        `,
        [id, nomorIzin, jenis, namaProduk]
      )

      if (res.rowCount && res.rowCount > 0) {
        insertedCount += 1
      }
    }

    await client.query("COMMIT")

    const totalRes = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM app_master_akd_akl`
    )
    const totalCount = Number(totalRes.rows[0]?.count ?? 0)

    console.log(
      `Done! Seeded ${insertedCount} new AKD/AKL records from product catalog. Total rows in app_master_akd_akl: ${totalCount}.`
    )
  } catch (err) {
    await client.query("ROLLBACK")
    console.error("Failed to setup app_master_akd_akl:", err)
    process.exitCode = 1
  } finally {
    await client.end()
  }
}

void setupMasterAkd()
