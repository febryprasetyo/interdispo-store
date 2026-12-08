import * as crypto from "crypto"
import type { PoolClient } from "pg"
import { getPgPool } from "../db"

export const newLedgerId = () => `ptl_${crypto.randomBytes(10).toString("hex")}`

/** Creates the balance row if needed and locks it for the rest of the transaction. */
export async function lockPointsAccount(client: PoolClient, customerId: string): Promise<void> {
  await client.query(
    `INSERT INTO interdispo_points_account (customer_id) VALUES ($1) ON CONFLICT (customer_id) DO NOTHING`,
    [customerId]
  )
  await client.query(
    `SELECT customer_id FROM interdispo_points_account WHERE customer_id = $1 FOR UPDATE`,
    [customerId]
  )
}

/** Recomputes the balance row from the ledger (call after every ledger change, same transaction). */
export async function refreshPointsAccount(client: PoolClient, customerId: string): Promise<void> {
  await client.query(
    `WITH sums AS (
       SELECT
         COALESCE(SUM(points) FILTER (WHERE status = 'active'), 0) AS active_balance,
         COALESCE(SUM(points) FILTER (WHERE status = 'pending'), 0) AS pending_balance,
         COALESCE(SUM(points) FILTER (WHERE status = 'active' AND entry_type IN ('earn', 'opening')), 0)
           AS lifetime_earned,
         COALESCE(-SUM(points) FILTER (WHERE status = 'active' AND entry_type IN ('redeem', 'redeem_reversal')), 0)
           AS lifetime_redeemed
       FROM interdispo_points_ledger
       WHERE customer_id = $1
     )
     UPDATE interdispo_points_account a
     SET active_balance = s.active_balance,
         pending_balance = s.pending_balance,
         lifetime_earned = s.lifetime_earned,
         lifetime_redeemed = s.lifetime_redeemed,
         updated_at = NOW()
     FROM sums s
     WHERE a.customer_id = $1`,
    [customerId]
  )
}

/** Runs `fn` in its own transaction on a dedicated pool connection. */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPgPool().connect()
  try {
    await client.query("BEGIN")
    const result = await fn(client)
    await client.query("COMMIT")
    return result
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined)
    throw err
  } finally {
    client.release()
  }
}

/**
 * Takes `points` from the customer's unspent active points, soonest expiry first, and returns the
 * ids it took from. The caller has locked the account and checked the balance covers `points`.
 */
export async function spendActivePointsFifo(
  client: PoolClient,
  customerId: string,
  points: number
): Promise<string[]> {
  const sources = await client.query<{ id: string; remaining: number }>(
    `SELECT id, remaining
     FROM interdispo_points_ledger
     WHERE customer_id = $1 AND status = 'active' AND remaining > 0 AND points > 0
     ORDER BY expires_at ASC NULLS LAST, created_at ASC
     FOR UPDATE`,
    [customerId]
  )
  let left = points
  const spentIds: string[] = []
  for (const src of sources.rows) {
    if (left <= 0) break
    const take = Math.min(left, src.remaining)
    await client.query(
      `UPDATE interdispo_points_ledger SET remaining = remaining - $2, updated_at = NOW() WHERE id = $1`,
      [src.id, take]
    )
    spentIds.push(src.id)
    left -= take
  }
  return spentIds
}
