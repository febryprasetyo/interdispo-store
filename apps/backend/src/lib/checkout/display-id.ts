import crypto from "crypto"
import type { PoolClient } from "pg"
import { CheckoutError } from "./types"

const MAX_ATTEMPTS = 8

/** `IDP-YYYYMMDD-XXXX` in WIB (UTC+7); the 4-hex suffix gives 65,536 ids per day. */
export function generateDisplayId(now: Date = new Date()): string {
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000)
  const yyyy = wib.getUTCFullYear()
  const mm = String(wib.getUTCMonth() + 1).padStart(2, "0")
  const dd = String(wib.getUTCDate()).padStart(2, "0")
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase()
  return `IDP-${yyyy}${mm}${dd}-${suffix}`
}

/**
 * Picks a display id that is not used yet. Without this, a random collision (about 7% chance per
 * day at 100 orders/day) hit the UNIQUE constraint on interdispo_order_meta.display_id and failed
 * the whole checkout. The transaction-scoped advisory lock stops two concurrent checkouts from
 * claiming the same candidate; it is released at COMMIT/ROLLBACK.
 */
export async function allocateDisplayId(client: PoolClient, generate: () => string = generateDisplayId): Promise<string> {
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const candidate = generate()
    await client.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [`display_id:${candidate}`])
    const taken = await client.query(`SELECT 1 FROM interdispo_order_meta WHERE display_id = $1 LIMIT 1`, [candidate])
    if (taken.rows.length === 0) return candidate
  }
  throw new CheckoutError(503, "DISPLAY_ID_EXHAUSTED", "Gagal membuat nomor pesanan, silakan coba lagi.")
}
