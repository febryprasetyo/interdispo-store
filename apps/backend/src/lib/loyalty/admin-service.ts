import type {
  AdminCustomerPoints,
  AdminOrderPoints,
  LoyaltyOverview,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { getOrderPointsMap, getPointsSummary } from "./account-service"
import {
  lockPointsAccount,
  newLedgerId,
  refreshPointsAccount,
  spendActivePointsFifo,
  withTransaction,
} from "./ledger-store"
import { getLoyaltyConfig } from "./settings"

export const MAX_ADJUST_POINTS = 1_000_000
export const MIN_ADJUST_REASON_LENGTH = 5
export const MAX_ADJUST_REASON_LENGTH = 300

/** Validation or state error of a manual points correction; `status` is the HTTP status. */
export class PointsAdjustError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message)
    this.name = "PointsAdjustError"
  }
}

/** Balance card for the Admin customer detail. */
export async function getAdminCustomerPoints(customerId: string): Promise<AdminCustomerPoints> {
  const [summary, totals] = await Promise.all([
    getPointsSummary(customerId),
    getPgPool().query<{ lifetime_earned: number; lifetime_redeemed: number }>(
      `SELECT lifetime_earned, lifetime_redeemed FROM interdispo_points_account WHERE customer_id = $1`,
      [customerId]
    ),
  ])
  const row = totals.rows[0]
  return {
    ...summary,
    lifetimeEarned: Number(row?.lifetime_earned ?? 0),
    lifetimeRedeemed: Number(row?.lifetime_redeemed ?? 0),
  }
}

/** Checks the body of an adjust request; returns the cleaned values. */
export function validateAdjustInput(body: unknown): { points: number; reason: string } {
  const raw = (body ?? {}) as { points?: unknown; reason?: unknown }
  const points = Number(raw.points)
  if (!Number.isInteger(points) || points === 0 || Math.abs(points) > MAX_ADJUST_POINTS) {
    throw new PointsAdjustError(
      400,
      "INVALID_POINTS",
      `Jumlah poin harus bilangan bulat selain 0, maksimal ${MAX_ADJUST_POINTS.toLocaleString("id-ID")}.`
    )
  }
  const reason = typeof raw.reason === "string" ? raw.reason.trim() : ""
  if (reason.length < MIN_ADJUST_REASON_LENGTH || reason.length > MAX_ADJUST_REASON_LENGTH) {
    throw new PointsAdjustError(
      400,
      "INVALID_REASON",
      `Alasan koreksi wajib diisi (${MIN_ADJUST_REASON_LENGTH}–${MAX_ADJUST_REASON_LENGTH} karakter).`
    )
  }
  return { points, reason }
}

/**
 * Manual correction by an admin. Added points are active at once and expire like earned points;
 * removed points come out of the soonest-expiring active points and may not exceed the active
 * balance. The ledger row keeps the admin's email and the reason as the audit trail.
 */
export async function adjustCustomerPoints(params: {
  customerId: string
  points: number
  reason: string
  actorEmail: string
}): Promise<AdminCustomerPoints> {
  const { settings } = await getLoyaltyConfig()
  await withTransaction(async (client) => {
    const customer = await client.query(
      `SELECT id FROM customer WHERE id = $1 AND deleted_at IS NULL`,
      [params.customerId]
    )
    if (!customer.rows[0]) {
      throw new PointsAdjustError(404, "CUSTOMER_NOT_FOUND", "Pelanggan tidak ditemukan.")
    }
    await lockPointsAccount(client, params.customerId)

    if (params.points > 0) {
      await client.query(
        `INSERT INTO interdispo_points_ledger
           (id, customer_id, entry_type, status, points, remaining, reason, created_by, activates_at, expires_at)
         VALUES ($1, $2, 'adjust', 'active', $3, $3, $4, $5, NOW(),
                 CASE WHEN $6::int > 0 THEN NOW() + make_interval(months => $6::int) ELSE NULL END)`,
        [newLedgerId(), params.customerId, params.points, params.reason, params.actorEmail, settings.expiryMonths]
      )
    } else {
      const take = -params.points
      const balance = await client.query<{ spendable: string }>(
        `SELECT COALESCE(SUM(remaining), 0)::text AS spendable
         FROM interdispo_points_ledger
         WHERE customer_id = $1 AND status = 'active' AND remaining > 0 AND points > 0`,
        [params.customerId]
      )
      const spendable = Number(balance.rows[0]?.spendable ?? 0)
      const account = await client.query<{ active_balance: number }>(
        `SELECT active_balance FROM interdispo_points_account WHERE customer_id = $1`,
        [params.customerId]
      )
      const available = Math.min(spendable, Number(account.rows[0]?.active_balance ?? 0))
      if (take > available) {
        throw new PointsAdjustError(
          409,
          "ADJUST_EXCEEDS_BALANCE",
          `Pengurangan melebihi saldo aktif (${Math.max(0, available)} poin).`
        )
      }
      await spendActivePointsFifo(client, params.customerId, take)
      await client.query(
        `INSERT INTO interdispo_points_ledger
           (id, customer_id, entry_type, status, points, reason, created_by, activates_at)
         VALUES ($1, $2, 'adjust', 'active', $3, $4, $5, NOW())`,
        [newLedgerId(), params.customerId, params.points, params.reason, params.actorEmail]
      )
    }
    await refreshPointsAccount(client, params.customerId)
  })
  return getAdminCustomerPoints(params.customerId)
}

/** Program KPIs for the Admin customers page. Months follow Asia/Jakarta. */
export async function getLoyaltyOverview(): Promise<LoyaltyOverview> {
  const pool = getPgPool()
  const [{ settings }, accounts, month] = await Promise.all([
    getLoyaltyConfig(),
    pool.query<{ outstanding: string; pending: string; members: string }>(
      `SELECT COALESCE(SUM(active_balance) FILTER (WHERE active_balance > 0), 0)::text AS outstanding,
              COALESCE(SUM(pending_balance), 0)::text AS pending,
              COUNT(*) FILTER (WHERE active_balance > 0)::text AS members
       FROM interdispo_points_account`
    ),
    pool.query<{ redeemed: string; expired: string }>(
      `SELECT COALESCE(-SUM(points) FILTER (WHERE entry_type IN ('redeem', 'redeem_reversal')), 0)::text AS redeemed,
              COALESCE(-SUM(points) FILTER (WHERE entry_type = 'expire'), 0)::text AS expired
       FROM interdispo_points_ledger
       WHERE status = 'active'
         AND created_at >= (date_trunc('month', NOW() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta')`
    ),
  ])
  const outstanding = Number(accounts.rows[0]?.outstanding ?? 0)
  return {
    pointsEnabled: settings.pointsEnabled,
    pointValueRupiah: settings.pointValueRupiah,
    outstandingActivePoints: outstanding,
    outstandingValueRupiah: outstanding * settings.pointValueRupiah,
    pendingPoints: Number(accounts.rows[0]?.pending ?? 0),
    membersWithBalance: Number(accounts.rows[0]?.members ?? 0),
    redeemedThisMonth: Math.max(0, Number(month.rows[0]?.redeemed ?? 0)),
    expiredThisMonth: Math.max(0, Number(month.rows[0]?.expired ?? 0)),
  }
}

/** Points earned and used on one order. */
export async function getAdminOrderPoints(orderId: string): Promise<AdminOrderPoints> {
  const [earnedMap, meta] = await Promise.all([
    getOrderPointsMap([orderId]),
    getPgPool().query<{ points_redeemed: number; points_discount_amount: string }>(
      `SELECT points_redeemed, points_discount_amount::text FROM interdispo_order_meta WHERE order_id = $1`,
      [orderId]
    ),
  ])
  return {
    earned: earnedMap.get(orderId) ?? null,
    redeemed: Number(meta.rows[0]?.points_redeemed ?? 0),
    discountAmount: Number(meta.rows[0]?.points_discount_amount ?? 0),
  }
}
