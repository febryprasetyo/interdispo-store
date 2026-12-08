import type { PoolClient } from "pg"
import type { CheckoutPointsQuote, LoyaltySettings } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { computeRedeemCap, computeRedeemReturnPoints } from "./calc"
import { lockPointsAccount, newLedgerId, refreshPointsAccount } from "./ledger-store"
import { getLoyaltyConfig } from "./settings"

export const ORDER_CANCELED_REASON = "order_canceled"

/** Raised inside the checkout transaction; the checkout maps it to a CheckoutError. */
export class PointsRedeemError extends Error {
  constructor(
    public readonly code: "POINTS_BALANCE_CHANGED" | "POINTS_BELOW_MINIMUM" | "POINTS_NOT_ALLOWED",
    message: string
  ) {
    super(message)
    this.name = "PointsRedeemError"
  }
}

/** Live active balance from the ledger (call after locking the account when it must be exact). */
async function readActiveBalance(client: PoolClient | ReturnType<typeof getPgPool>, customerId: string) {
  const res = await client.query<{ balance: string }>(
    `SELECT COALESCE(SUM(points), 0)::text AS balance
     FROM interdispo_points_ledger WHERE customer_id = $1 AND status = 'active'`,
    [customerId]
  )
  return Number(res.rows[0]?.balance ?? 0)
}

/** What the customer could use on a cart whose product amount (after promo) is `productAmount`. */
export async function quoteRedeem(
  customerId: string | null,
  productAmount: number
): Promise<CheckoutPointsQuote> {
  const { settings } = await getLoyaltyConfig()
  const base = {
    pointValueRupiah: settings.pointValueRupiah,
    minRedeemPoints: settings.minRedeemPoints,
    maxRedeemPercent: settings.maxRedeemPercent,
  }
  if (!customerId) {
    return { ...base, activeBalance: 0, usablePoints: 0, discountAmount: 0, reasonIfZero: "not_logged_in" }
  }
  const activeBalance = await readActiveBalance(getPgPool(), customerId)
  const cap = computeRedeemCap({ productAmount, activeBalance, settings })
  return {
    ...base,
    activeBalance,
    usablePoints: cap.usablePoints,
    discountAmount: cap.usablePoints * settings.pointValueRupiah,
    reasonIfZero: cap.reasonIfZero,
  }
}

/**
 * Validates and spends `points` for a new order, in the checkout transaction. Spends the
 * soonest-expiring unspent points first and records the earliest expiry on the redeem row, so a
 * later return of these points does not extend their validity.
 */
export async function applyRedeemInTx(
  client: PoolClient,
  params: {
    customerId: string | null | undefined
    orderId: string
    points: number
    productAmount: number
    settings: LoyaltySettings
  }
): Promise<{ points: number; discountAmount: number }> {
  const points = Math.round(params.points)
  if (!params.customerId) {
    throw new PointsRedeemError("POINTS_NOT_ALLOWED", "Masuk ke akun Anda untuk memakai poin.")
  }
  if (points < Math.max(1, params.settings.minRedeemPoints)) {
    throw new PointsRedeemError(
      "POINTS_BELOW_MINIMUM",
      `Minimal pemakaian ${params.settings.minRedeemPoints} poin.`
    )
  }

  await lockPointsAccount(client, params.customerId)
  const activeBalance = await readActiveBalance(client, params.customerId)
  const cap = computeRedeemCap({ productAmount: params.productAmount, activeBalance, settings: params.settings })
  if (points > cap.usablePoints) {
    throw new PointsRedeemError(
      "POINTS_BALANCE_CHANGED",
      "Saldo poin Anda berubah. Periksa kembali poin yang dapat dipakai."
    )
  }

  const sources = await client.query<{ id: string; remaining: number }>(
    `SELECT id, remaining
     FROM interdispo_points_ledger
     WHERE customer_id = $1 AND status = 'active' AND remaining > 0 AND points > 0
     ORDER BY expires_at ASC NULLS LAST, created_at ASC
     FOR UPDATE`,
    [params.customerId]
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

  // Earliest expiry is copied in SQL: a JS Date would drop the microseconds.
  const discountAmount = points * params.settings.pointValueRupiah
  await client.query(
    `INSERT INTO interdispo_points_ledger
       (id, customer_id, order_id, entry_type, status, points, basis_amount, expires_at, created_by)
     VALUES ($1, $2, $3, 'redeem', 'active', $4, $5,
             (SELECT MIN(expires_at) FROM interdispo_points_ledger WHERE id = ANY($6::text[])), 'system')`,
    [newLedgerId(), params.customerId, params.orderId, -points, Math.round(params.productAmount), spentIds]
  )
  await refreshPointsAccount(client, params.customerId)
  return { points, discountAmount }
}

/**
 * Gives back points used on an order, once per `reason`: all of them for a cancellation or a full
 * payment refund (`refundAmount` null), or the refunded share for a return claim. Runs in the
 * caller's transaction. Returned points keep the expiry of the points that were spent.
 */
export async function reverseRedeemInTx(
  client: PoolClient,
  orderId: string,
  reason: string,
  refundAmount: number | null
): Promise<number> {
  const peek = await client.query<{ customer_id: string }>(
    `SELECT customer_id FROM interdispo_points_ledger WHERE order_id = $1 AND entry_type = 'redeem'`,
    [orderId]
  )
  const customerId = peek.rows[0]?.customer_id
  if (!customerId) return 0
  await lockPointsAccount(client, customerId)

  const res = await client.query<{ id: string; points: number; basis_amount: string | null; returned: string }>(
    `SELECT r.id, r.points, r.basis_amount::text AS basis_amount,
            COALESCE((
              SELECT SUM(x.points) FROM interdispo_points_ledger x
              WHERE x.order_id = r.order_id AND x.entry_type = 'redeem_reversal' AND x.status = 'active'
            ), 0)::text AS returned
     FROM interdispo_points_ledger r
     WHERE r.order_id = $1 AND r.entry_type = 'redeem' AND r.status = 'active'`,
    [orderId]
  )
  const redeem = res.rows[0]
  if (!redeem) return 0
  const points = computeRedeemReturnPoints({
    redeemedPoints: -redeem.points,
    productAmount: Number(redeem.basis_amount ?? 0),
    refundAmount,
    alreadyReturned: Number(redeem.returned),
  })
  if (points <= 0) return 0

  const inserted = await client.query(
    `INSERT INTO interdispo_points_ledger
       (id, customer_id, order_id, entry_type, status, points, remaining, reason, expires_at, created_by)
     VALUES ($1, $2, $3, 'redeem_reversal', 'active', $4, $4, $5,
             (SELECT expires_at FROM interdispo_points_ledger WHERE id = $6), 'system')
     ON CONFLICT DO NOTHING
     RETURNING id`,
    [newLedgerId(), customerId, orderId, points, reason, redeem.id]
  )
  if (!inserted.rows[0]) return 0
  await refreshPointsAccount(client, customerId)
  return points
}
