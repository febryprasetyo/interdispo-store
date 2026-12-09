import type {
  OrderPointsEarned,
  PointsEntryStatus,
  PointsEntryType,
  PointsHistoryPage,
  PointsSummary,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { EXPIRING_SOON_DAYS } from "./constants"
import { getLoyaltyConfig } from "./settings"

const toIso = (value: string | Date | null): string | null =>
  value ? new Date(value).toISOString() : null

/** Balance card data for the customer account. */
export async function getPointsSummary(customerId: string): Promise<PointsSummary> {
  const pool = getPgPool()
  const [{ settings }, accountRes, expiringRes] = await Promise.all([
    getLoyaltyConfig(),
    pool.query<{ active_balance: number; pending_balance: number }>(
      `SELECT active_balance, pending_balance FROM interdispo_points_account WHERE customer_id = $1`,
      [customerId]
    ),
    pool.query<{ expires_on: string | Date; points: string }>(
      `SELECT MIN(expires_at) AS expires_on, SUM(remaining)::text AS points
       FROM interdispo_points_ledger
       WHERE customer_id = $1 AND status = 'active' AND remaining > 0
         AND expires_at IS NOT NULL AND expires_at <= NOW() + make_interval(days => $2)
       GROUP BY expires_at::date
       ORDER BY expires_at::date
       LIMIT 1`,
      [customerId, EXPIRING_SOON_DAYS]
    ),
  ])
  const account = accountRes.rows[0]
  const expiring = expiringRes.rows[0]
  return {
    activeBalance: Number(account?.active_balance ?? 0),
    pendingBalance: Number(account?.pending_balance ?? 0),
    expiringSoon: expiring
      ? { points: Number(expiring.points), expiresAt: toIso(expiring.expires_on)! }
      : null,
    earnRupiahPerPoint: settings.earnRupiahPerPoint,
    pointValueRupiah: settings.pointValueRupiah,
    pointsEnabled: settings.pointsEnabled,
    minRedeemPoints: settings.minRedeemPoints,
    maxRedeemPercent: settings.maxRedeemPercent,
    expiryMonths: settings.expiryMonths,
  }
}

interface HistoryRow {
  id: string
  entry_type: PointsEntryType
  status: PointsEntryStatus
  points: number
  reason: string | null
  order_display_id: string | null
  delivered_at: string | Date | null
  activates_at: string | Date | null
  expires_at: string | Date | null
  created_at: string | Date
  created_by: string | null
}

/** Newest-first ledger entries of the customer, `limit` per page. */
export async function listPointsHistory(
  customerId: string,
  limit: number,
  offset: number,
  opts: { includeActor?: boolean } = {}
): Promise<PointsHistoryPage> {
  const safeLimit = Math.min(50, Math.max(1, Math.round(limit) || 20))
  const safeOffset = Math.max(0, Math.round(offset) || 0)
  const { returnClaimWindowHours } = await getLoyaltyConfig()
  const res = await getPgPool().query<HistoryRow>(
    `SELECT l.id, l.entry_type, l.status, l.points, l.reason, l.activates_at, l.expires_at, l.created_at, l.created_by,
            COALESCE(m.display_id, o.custom_display_id, o.display_id::text) AS order_display_id,
            sh.delivered_at
     FROM interdispo_points_ledger l
     LEFT JOIN "order" o ON o.id = l.order_id
     LEFT JOIN interdispo_order_meta m ON m.order_id = l.order_id
     LEFT JOIN LATERAL (
       SELECT MAX(s.delivered_at) AS delivered_at FROM interdispo_shipments s WHERE s.order_id = l.order_id
     ) sh ON TRUE
     WHERE l.customer_id = $1
     ORDER BY l.created_at DESC, l.id DESC
     LIMIT $2 OFFSET $3`,
    [customerId, safeLimit + 1, safeOffset]
  )

  const windowMs = returnClaimWindowHours * 60 * 60 * 1000
  const entries = res.rows.slice(0, safeLimit).map((row) => {
    const pendingEta =
      row.status === "pending" && row.entry_type === "earn" && row.delivered_at
        ? new Date(new Date(row.delivered_at).getTime() + windowMs).toISOString()
        : null
    return {
      id: row.id,
      entryType: row.entry_type,
      status: row.status,
      points: Number(row.points),
      orderDisplayId: row.order_display_id,
      // Admin correction notes are internal; customers only see that an admin adjusted points.
      reason: opts.includeActor || row.entry_type !== "adjust" ? row.reason : null,
      activatesAt: row.status === "pending" ? pendingEta : toIso(row.activates_at),
      expiresAt: toIso(row.expires_at),
      createdAt: toIso(row.created_at)!,
      ...(opts.includeActor ? { createdBy: row.created_by } : {}),
    }
  })
  return { entries, hasMore: res.rows.length > safeLimit }
}

/** Net points earned per order (earn minus its clawbacks), for the order list/detail. */
export async function getOrderPointsMap(orderIds: string[]): Promise<Map<string, OrderPointsEarned>> {
  const map = new Map<string, OrderPointsEarned>()
  if (orderIds.length === 0) return map
  const res = await getPgPool().query<{ order_id: string; status: PointsEntryStatus; net: string }>(
    `SELECT e.order_id, e.status,
            (e.points + COALESCE((
              SELECT SUM(c.points) FROM interdispo_points_ledger c
              WHERE c.order_id = e.order_id AND c.entry_type = 'clawback' AND c.status <> 'void'
            ), 0))::text AS net
     FROM interdispo_points_ledger e
     WHERE e.entry_type = 'earn' AND e.order_id = ANY($1::text[])`,
    [orderIds]
  )
  for (const row of res.rows) {
    map.set(row.order_id, { points: Math.max(0, Number(row.net)), status: row.status })
  }
  return map
}
