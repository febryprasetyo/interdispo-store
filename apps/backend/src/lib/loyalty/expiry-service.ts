import type { PoolClient } from "pg"
import { getPgPool } from "../db"
import { lockPointsAccount, newLedgerId, refreshPointsAccount, withTransaction } from "./ledger-store"

export const POINTS_EXPIRED_REASON = "expired"
export const POINTS_ERASURE_REASON = "erasure"

/**
 * How many points actually leave the balance when `remaining` unspent points expire. A negative
 * debt (a clawback on points already spent) absorbs expiring points first, so the balance never
 * drops twice for the same points.
 */
export function computeExpirePoints(expiringRemaining: number, activeBalance: number): number {
  return Math.max(0, Math.min(Math.round(expiringRemaining), Math.round(activeBalance)))
}

async function expireCustomer(client: PoolClient, customerId: string): Promise<number> {
  await lockPointsAccount(client, customerId)
  const due = await client.query<{ id: string; remaining: number }>(
    `SELECT id, remaining FROM interdispo_points_ledger
     WHERE customer_id = $1 AND status = 'active' AND points > 0 AND remaining > 0
       AND expires_at IS NOT NULL AND expires_at <= NOW()
     FOR UPDATE`,
    [customerId]
  )
  if (due.rows.length === 0) return 0
  const expiring = due.rows.reduce((sum, row) => sum + Number(row.remaining), 0)
  const balance = await client.query<{ active: string }>(
    `SELECT COALESCE(SUM(points), 0)::text AS active
     FROM interdispo_points_ledger WHERE customer_id = $1 AND status = 'active'`,
    [customerId]
  )
  const points = computeExpirePoints(expiring, Number(balance.rows[0]?.active ?? 0))

  await client.query(
    `UPDATE interdispo_points_ledger SET remaining = 0, updated_at = NOW() WHERE id = ANY($1::text[])`,
    [due.rows.map((row) => row.id)]
  )
  if (points > 0) {
    await client.query(
      `INSERT INTO interdispo_points_ledger
         (id, customer_id, entry_type, status, points, reason, created_by, activates_at)
       VALUES ($1, $2, 'expire', 'active', $3, $4, 'system', NOW())`,
      [newLedgerId(), customerId, -points, POINTS_EXPIRED_REASON]
    )
  }
  await refreshPointsAccount(client, customerId)
  return points
}

/**
 * Expires every unspent point whose `expires_at` has passed, one transaction per customer.
 * Safe to repeat: expired rows end with `remaining = 0` and are not picked up again.
 */
export async function expireDuePoints(limit = 500): Promise<{ customers: number; points: number }> {
  const res = await getPgPool().query<{ customer_id: string }>(
    `SELECT DISTINCT customer_id FROM interdispo_points_ledger
     WHERE status = 'active' AND points > 0 AND remaining > 0
       AND expires_at IS NOT NULL AND expires_at <= NOW()
     LIMIT $1`,
    [limit]
  )
  let points = 0
  let customers = 0
  for (const row of res.rows) {
    try {
      const expired = await withTransaction((client) => expireCustomer(client, row.customer_id))
      points += expired
      customers += 1
    } catch (err) {
      console.error("[points-expiry] customer failed:", row.customer_id, err instanceof Error ? err.message : err)
    }
  }
  return { customers, points }
}

/**
 * UU PDP erasure (SDD §5.6), inside the erasure transaction: the ledger stays as a financial
 * record, but free-text admin reasons are cleared, pending earns are voided, and the remaining
 * active balance is forfeited with an `adjust` row (reason `erasure`). Returns forfeited points.
 */
export async function forfeitPointsForErasureInTx(
  client: Pick<PoolClient, "query">,
  customerIds: string[]
): Promise<number> {
  if (customerIds.length === 0) return 0
  let forfeited = 0
  for (const customerId of [...customerIds].sort()) {
    await lockPointsAccount(client as PoolClient, customerId)
    await client.query(
      `UPDATE interdispo_points_ledger SET reason = NULL, updated_at = NOW()
       WHERE customer_id = $1 AND entry_type = 'adjust' AND reason IS NOT NULL`,
      [customerId]
    )
    await client.query(
      `UPDATE interdispo_points_ledger SET status = 'void', updated_at = NOW()
       WHERE customer_id = $1 AND status = 'pending'`,
      [customerId]
    )
    await client.query(
      `UPDATE interdispo_points_ledger SET remaining = 0, updated_at = NOW()
       WHERE customer_id = $1 AND remaining > 0`,
      [customerId]
    )
    const balance = await client.query<{ active: string }>(
      `SELECT COALESCE(SUM(points), 0)::text AS active
       FROM interdispo_points_ledger WHERE customer_id = $1 AND status = 'active'`,
      [customerId]
    )
    const active = Math.round(Number(balance.rows[0]?.active ?? 0))
    if (active > 0) {
      await client.query(
        `INSERT INTO interdispo_points_ledger
           (id, customer_id, entry_type, status, points, reason, created_by, activates_at)
         VALUES ($1, $2, 'adjust', 'active', $3, $4, 'system', NOW())`,
        [newLedgerId(), customerId, -active, POINTS_ERASURE_REASON]
      )
      forfeited += active
    }
    await refreshPointsAccount(client as PoolClient, customerId)
  }
  return forfeited
}
