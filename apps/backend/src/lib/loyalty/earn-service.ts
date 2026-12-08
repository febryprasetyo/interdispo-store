import type { PoolClient } from "pg"
import { addMonths, computeEarnBasis, computeEarnPoints } from "./calc"
import { lockPointsAccount, newLedgerId, refreshPointsAccount, withTransaction } from "./ledger-store"
import { getLoyaltyConfig, type LoyaltyRuntimeConfig } from "./settings"

interface EarnableOrderRow {
  customer_id: string | null
  order_status: string
  metadata: Record<string, unknown> | null
  payment_status: string | null
  points_discount_amount: string | null
  has_account: boolean | null
  has_refunded_attempt: boolean
}

export interface EnsureEarnResult {
  created: boolean
  points: number
}

/**
 * Records the pending earn for a paid order of a registered customer. Idempotent: replays
 * (webhook retries, the maintenance sweep, guest-order claims) never create a second earn.
 */
export async function ensureEarnForOrder(
  orderId: string,
  config?: LoyaltyRuntimeConfig
): Promise<EnsureEarnResult> {
  const { settings } = config ?? (await getLoyaltyConfig())
  if (!settings.pointsEnabled) return { created: false, points: 0 }

  return withTransaction(async (client) => {
    const res = await client.query<EarnableOrderRow>(
      `SELECT o.customer_id, o.status::text AS order_status, o.metadata,
              m.payment_status, m.points_discount_amount::text AS points_discount_amount,
              c.has_account,
              EXISTS (
                SELECT 1 FROM interdispo_payment_attempts a
                WHERE a.order_id = o.id AND a.transaction_status = 'refunded'
              ) AS has_refunded_attempt
       FROM "order" o
       JOIN interdispo_order_meta m ON m.order_id = o.id
       LEFT JOIN customer c ON c.id = o.customer_id AND c.deleted_at IS NULL
       WHERE o.id = $1 AND o.deleted_at IS NULL
       FOR UPDATE OF m`,
      [orderId]
    )
    const row = res.rows[0]
    if (
      !row ||
      !row.customer_id ||
      row.has_account !== true ||
      row.payment_status !== "settlement" ||
      row.order_status === "canceled" ||
      row.has_refunded_attempt
    ) {
      return { created: false, points: 0 }
    }

    const basis = computeEarnBasis(row.metadata, Number(row.points_discount_amount ?? 0))
    const points = computeEarnPoints(basis, settings.earnRupiahPerPoint)
    if (points <= 0) return { created: false, points: 0 }

    await lockPointsAccount(client, row.customer_id)
    const inserted = await client.query(
      `INSERT INTO interdispo_points_ledger
         (id, customer_id, order_id, entry_type, status, points, basis_amount, created_by)
       VALUES ($1, $2, $3, 'earn', 'pending', $4, $5, 'system')
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [newLedgerId(), row.customer_id, orderId, points, basis]
    )
    if (!inserted.rows[0]) return { created: false, points: 0 }

    await refreshPointsAccount(client, row.customer_id)
    return { created: true, points }
  })
}

interface PendingEarnRow {
  id: string
  customer_id: string
  status: string
}

/** Activates one pending earn (and its pending clawbacks) in a single transaction. */
export async function activateOrderEarn(orderId: string, expiryMonths: number): Promise<boolean> {
  return withTransaction(async (client) => {
    const earn = await lockOrderEarn(client, orderId)
    if (!earn || earn.status !== "pending") return false

    const netRes = await client.query<{ net: string }>(
      `SELECT COALESCE(SUM(points), 0)::text AS net
       FROM interdispo_points_ledger
       WHERE order_id = $1 AND status = 'pending'`,
      [orderId]
    )
    const net = Math.max(0, Number(netRes.rows[0]?.net ?? 0))
    const expiresAt = expiryMonths > 0 ? addMonths(new Date(), expiryMonths) : null

    await client.query(
      `UPDATE interdispo_points_ledger
       SET status = 'active', activates_at = NOW(), updated_at = NOW()
       WHERE order_id = $1 AND status = 'pending'`,
      [orderId]
    )
    await client.query(
      `UPDATE interdispo_points_ledger
       SET remaining = $2, expires_at = $3, updated_at = NOW()
       WHERE id = $1`,
      [earn.id, net, expiresAt]
    )
    await refreshPointsAccount(client, earn.customer_id)
    return true
  })
}

/** Voids the pending earn of an order that was canceled or refunded before activation. */
export async function voidPendingOrderEarn(orderId: string): Promise<boolean> {
  return withTransaction(async (client) => {
    const earn = await lockOrderEarn(client, orderId)
    if (!earn || earn.status !== "pending") return false
    await client.query(
      `UPDATE interdispo_points_ledger
       SET status = 'void', updated_at = NOW()
       WHERE order_id = $1 AND status = 'pending'`,
      [orderId]
    )
    await refreshPointsAccount(client, earn.customer_id)
    return true
  })
}

/** Locks the customer's balance row, then the order's earn row. Lock order is always account → ledger. */
export async function lockOrderEarn(
  client: PoolClient,
  orderId: string
): Promise<(PendingEarnRow & { points: number; basis_amount: number; remaining: number | null }) | null> {
  const peek = await client.query<{ customer_id: string }>(
    `SELECT customer_id FROM interdispo_points_ledger WHERE order_id = $1 AND entry_type = 'earn'`,
    [orderId]
  )
  const customerId = peek.rows[0]?.customer_id
  if (!customerId) return null
  await lockPointsAccount(client, customerId)

  const res = await client.query<{
    id: string
    customer_id: string
    status: string
    points: number
    basis_amount: string | null
    remaining: number | null
  }>(
    `SELECT id, customer_id, status, points, basis_amount::text AS basis_amount, remaining
     FROM interdispo_points_ledger
     WHERE order_id = $1 AND entry_type = 'earn'
     FOR UPDATE`,
    [orderId]
  )
  const row = res.rows[0]
  if (!row) return null
  return { ...row, basis_amount: Number(row.basis_amount ?? 0) }
}
