import { getPgPool } from "../db"
import { computeClawbackPoints } from "./calc"
import { PAYMENT_REFUND_REASON, returnClaimReason } from "./constants"
import { lockOrderEarn, voidPendingOrderEarn } from "./earn-service"
import { newLedgerId, refreshPointsAccount, withTransaction } from "./ledger-store"
import { reverseRedeemInTx } from "./redeem-service"

/**
 * Takes back earned points for a refund on an order, once per `reason`.
 * A pending earn gets a pending clawback (netted on activation); an active earn gets an active
 * clawback and loses the same amount from its unspent `remaining`. If those points were already
 * spent the balance goes negative, which blocks redeeming until it is positive again.
 */
export async function applyOrderClawback(
  orderId: string,
  reason: string,
  refundAmount: number | null
): Promise<number> {
  return withTransaction(async (client) => {
    const earn = await lockOrderEarn(client, orderId)
    if (!earn || earn.status === "void") return 0

    const clawedRes = await client.query<{ clawed: string }>(
      `SELECT COALESCE(-SUM(points), 0)::text AS clawed
       FROM interdispo_points_ledger
       WHERE order_id = $1 AND entry_type = 'clawback' AND status <> 'void'`,
      [orderId]
    )
    const points = computeClawbackPoints({
      earnedPoints: earn.points,
      basis: earn.basis_amount,
      refundAmount,
      alreadyClawedBack: Number(clawedRes.rows[0]?.clawed ?? 0),
    })
    if (points <= 0) return 0

    const inserted = await client.query(
      `INSERT INTO interdispo_points_ledger
         (id, customer_id, order_id, entry_type, status, points, reason, created_by)
       VALUES ($1, $2, $3, 'clawback', $4, $5, $6, 'system')
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [newLedgerId(), earn.customer_id, orderId, earn.status, -points, reason]
    )
    if (!inserted.rows[0]) return 0

    if (earn.status === "active") {
      await client.query(
        `UPDATE interdispo_points_ledger
         SET remaining = GREATEST(0, COALESCE(remaining, 0) - $2), updated_at = NOW()
         WHERE id = $1`,
        [earn.id, points]
      )
    }
    await refreshPointsAccount(client, earn.customer_id)
    return points
  })
}

/**
 * A return claim was marked `refunded`: take back the refunded share of the points earned and
 * give back the same share of the points used on the order. Returns the points taken back.
 */
export async function applyReturnClaimRefund(claimId: string): Promise<number> {
  const res = await getPgPool().query<{ order_id: string; status: string; refund_amount: string }>(
    `SELECT order_id, status, refund_amount::text AS refund_amount
     FROM interdispo_return_claims WHERE id = $1`,
    [claimId]
  )
  const claim = res.rows[0]
  if (!claim || claim.status !== "refunded") return 0
  const amount = Number(claim.refund_amount) > 0 ? Number(claim.refund_amount) : null
  const reason = returnClaimReason(claimId)
  const taken = await applyOrderClawback(claim.order_id, reason, amount)
  await withTransaction((client) => reverseRedeemInTx(client, claim.order_id, reason, amount))
  return taken
}

/** Whole payment refunded at Midtrans: earned points are voided or taken back, used points returned. */
export async function applyPaymentRefund(orderId: string): Promise<void> {
  if (!(await voidPendingOrderEarn(orderId))) {
    await applyOrderClawback(orderId, PAYMENT_REFUND_REASON, null)
  }
  await withTransaction((client) => reverseRedeemInTx(client, orderId, PAYMENT_REFUND_REASON, null))
}
