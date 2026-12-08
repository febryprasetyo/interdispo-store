import { getPgPool } from "../db"
import { safeError } from "../safe-error"
import { OPEN_RETURN_CLAIM_STATUSES, PAYMENT_REFUND_REASON } from "./constants"
import { activateOrderEarn, ensureEarnForOrder, voidPendingOrderEarn } from "./earn-service"
import { applyPaymentRefund, applyReturnClaimRefund } from "./refund-service"
import { getLoyaltyConfig } from "./settings"

export interface PointsMaintenanceResult {
  earned: number
  voided: number
  paymentClawbacks: number
  returnClawbacks: number
  activated: number
  errors: number
}

/**
 * Self-healing sweep run by the `points-maintenance` job. Every step is idempotent, so it also
 * covers missed webhooks/hooks and the one-time opening balance for orders paid before the
 * program existed (SDD §8): those simply get their earn here and activate on the next step.
 */
export async function runPointsMaintenance(limit = 200): Promise<PointsMaintenanceResult> {
  const config = await getLoyaltyConfig()
  const pool = getPgPool()
  const result: PointsMaintenanceResult = {
    earned: 0,
    voided: 0,
    paymentClawbacks: 0,
    returnClawbacks: 0,
    activated: 0,
    errors: 0,
  }

  async function each(ids: string[], fn: (id: string) => Promise<boolean | number>, key: keyof PointsMaintenanceResult) {
    for (const id of ids) {
      try {
        const out = await fn(id)
        if (out === true || (typeof out === "number" && out > 0)) result[key] += 1
      } catch (err) {
        result.errors += 1
        console.error(`[points-maintenance] ${key} failed for ${id}:`, safeError(err))
      }
    }
  }

  // 1. Paid orders of registered customers that have no earn yet (and could earn at least 1 point).
  if (config.settings.pointsEnabled) {
    const missing = await pool.query<{ id: string }>(
      `SELECT o.id
       FROM "order" o
       JOIN interdispo_order_meta m ON m.order_id = o.id
       JOIN customer c ON c.id = o.customer_id AND c.has_account = TRUE AND c.deleted_at IS NULL
       WHERE o.deleted_at IS NULL AND o.status <> 'canceled' AND m.payment_status = 'settlement'
         AND NOT EXISTS (
           SELECT 1 FROM interdispo_points_ledger l WHERE l.order_id = o.id AND l.entry_type = 'earn'
         )
         AND NOT EXISTS (
           SELECT 1 FROM interdispo_payment_attempts a
           WHERE a.order_id = o.id AND a.transaction_status = 'refunded'
         )
         AND COALESCE((o.metadata->>'subtotal')::numeric, 0)
             - COALESCE((o.metadata->>'order_discount_amount')::numeric, (o.metadata->>'discount_amount')::numeric, 0)
             - m.points_discount_amount >= $1
       ORDER BY o.created_at
       LIMIT $2`,
      [config.settings.earnRupiahPerPoint, limit]
    )
    await each(missing.rows.map((r) => r.id), async (id) => (await ensureEarnForOrder(id, config)).created, "earned")
  }

  // 2. Pending earns whose order got canceled or fully refunded before activation.
  const toVoid = await pool.query<{ order_id: string }>(
    `SELECT l.order_id
     FROM interdispo_points_ledger l
     JOIN "order" o ON o.id = l.order_id
     WHERE l.entry_type = 'earn' AND l.status = 'pending'
       AND (o.status = 'canceled' OR EXISTS (
         SELECT 1 FROM interdispo_payment_attempts a
         WHERE a.order_id = o.id AND a.transaction_status = 'refunded'
       ))
     LIMIT $1`,
    [limit]
  )
  await each(toVoid.rows.map((r) => r.order_id), voidPendingOrderEarn, "voided")

  // 3. Orders whose payment was refunded at Midtrans after the earn activated or points were used.
  const refundedPayments = await pool.query<{ order_id: string }>(
    `SELECT DISTINCT l.order_id
     FROM interdispo_points_ledger l
     WHERE ((l.entry_type = 'earn' AND l.status = 'active') OR (l.entry_type = 'redeem' AND l.status = 'active'))
       AND EXISTS (
         SELECT 1 FROM interdispo_payment_attempts a
         WHERE a.order_id = l.order_id AND a.transaction_status = 'refunded'
       )
       AND NOT EXISTS (
         SELECT 1 FROM interdispo_points_ledger c
         WHERE c.order_id = l.order_id AND c.reason = $2
           AND c.entry_type = CASE WHEN l.entry_type = 'earn' THEN 'clawback' ELSE 'redeem_reversal' END
       )
     LIMIT $1`,
    [limit, PAYMENT_REFUND_REASON]
  )
  await each(
    refundedPayments.rows.map((r) => r.order_id),
    async (id) => {
      await applyPaymentRefund(id)
      return true
    },
    "paymentClawbacks"
  )

  // 4. Refunded return claims (reviewed in the last 30 days) whose points adjustment is missing.
  const refundedClaims = await pool.query<{ id: string }>(
    `SELECT r.id
     FROM interdispo_return_claims r
     WHERE r.status = 'refunded'
       AND r.reviewed_at > NOW() - INTERVAL '30 days'
       AND (
         (EXISTS (SELECT 1 FROM interdispo_points_ledger e
                  WHERE e.order_id = r.order_id AND e.entry_type = 'earn' AND e.status <> 'void')
          AND NOT EXISTS (SELECT 1 FROM interdispo_points_ledger c
                  WHERE c.order_id = r.order_id AND c.entry_type = 'clawback' AND c.reason = 'return:' || r.id))
         OR
         (EXISTS (SELECT 1 FROM interdispo_points_ledger d
                  WHERE d.order_id = r.order_id AND d.entry_type = 'redeem' AND d.status = 'active')
          AND NOT EXISTS (SELECT 1 FROM interdispo_points_ledger v
                  WHERE v.order_id = r.order_id AND v.entry_type = 'redeem_reversal' AND v.reason = 'return:' || r.id))
       )
     LIMIT $1`,
    [limit]
  )
  await each(
    refundedClaims.rows.map((r) => r.id),
    async (id) => {
      await applyReturnClaimRefund(id)
      return true
    },
    "returnClawbacks"
  )

  // 5. Pending earns whose parcel was delivered and whose return window passed with no open claim.
  const due = await pool.query<{ order_id: string }>(
    `SELECT l.order_id
     FROM interdispo_points_ledger l
     JOIN LATERAL (
       SELECT MAX(s.delivered_at) AS delivered_at FROM interdispo_shipments s WHERE s.order_id = l.order_id
     ) sh ON TRUE
     WHERE l.entry_type = 'earn' AND l.status = 'pending'
       AND sh.delivered_at IS NOT NULL
       AND sh.delivered_at + make_interval(hours => $2) <= NOW()
       AND NOT EXISTS (
         SELECT 1 FROM interdispo_return_claims r
         WHERE r.order_id = l.order_id AND r.status = ANY($3::text[])
       )
     ORDER BY sh.delivered_at
     LIMIT $1`,
    [limit, config.returnClaimWindowHours, [...OPEN_RETURN_CLAIM_STATUSES]]
  )
  await each(
    due.rows.map((r) => r.order_id),
    (id) => activateOrderEarn(id, config.settings.expiryMonths),
    "activated"
  )

  return result
}

