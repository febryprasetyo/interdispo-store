import { getPgPool } from "../db"

/** Kind of order activity the admin sound notifier announces. */
export type OrderAlertKind = "new_order" | "paid"

export interface OrderAlertItem {
  /** Stable dedupe key for the client: `${order_id}:${kind}`. */
  key: string
  kind: OrderAlertKind
  order_id: string
  display_id: string
  amount: number | null
  occurred_at: string
}

export interface OrderAlertsResponse {
  /** Database clock at query time; the client sends it back as the next `since`. */
  server_time: string
  alerts: OrderAlertItem[]
}

/** Longest look-back a client may ask for, so a stale tab never replays old orders. */
export const ORDER_ALERTS_MAX_LOOKBACK_MS = 15 * 60 * 1000
export const ORDER_ALERTS_MAX_ITEMS = 20

interface OrderAlertRow {
  order_id: string
  display_id: string
  created_at: Date | string
  paid_at: Date | string | null
  amount: string | number | null
  server_time: Date | string
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

function toAmount(value: string | number | null): number | null {
  if (value === null || value === undefined) return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

/**
 * Clamps the client-supplied cursor: invalid or missing values return null (bootstrap call,
 * no alerts), and anything older than the max look-back is pulled forward.
 */
export function normalizeAlertsSince(raw: unknown, now = Date.now()): Date | null {
  if (typeof raw !== "string" || !raw.trim()) return null
  const parsed = Date.parse(raw)
  if (!Number.isFinite(parsed)) return null
  const floor = now - ORDER_ALERTS_MAX_LOOKBACK_MS
  return new Date(Math.max(parsed, floor))
}

/**
 * Lists orders created, or paid, after `since`. Shipping-only staff get just the paid ones,
 * because that is when an order becomes work for the warehouse. Returns only ids, the display
 * number and the amount: no customer data leaves this endpoint.
 */
export async function listOrderAlerts(params: {
  since: Date | null
  kinds: OrderAlertKind[]
}): Promise<OrderAlertsResponse> {
  const pool = getPgPool()

  if (!params.since || params.kinds.length === 0) {
    const res = await pool.query<{ server_time: Date | string }>("SELECT NOW() AS server_time")
    return { server_time: toIso(res.rows[0].server_time), alerts: [] }
  }

  const res = await pool.query<OrderAlertRow>(
    `SELECT
       o.id AS order_id,
       COALESCE(m.display_id, o.custom_display_id, o.display_id::text, o.id) AS display_id,
       o.created_at,
       pa.paid_at,
       pa.gross_amount AS amount,
       NOW() AS server_time
     FROM "order" o
     LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
     LEFT JOIN LATERAL (
       SELECT
         gross_amount,
         COALESCE(
           settled_at,
           CASE WHEN transaction_status = 'capture' THEN updated_at END
         ) AS paid_at
       FROM interdispo_payment_attempts pa
       WHERE pa.order_id = o.id
       ORDER BY pa.attempt_no DESC, pa.created_at DESC
       LIMIT 1
     ) pa ON TRUE
     WHERE o.deleted_at IS NULL
       AND o.is_draft_order = FALSE
       AND (o.created_at > $1 OR pa.paid_at > $1)
     ORDER BY GREATEST(o.created_at, COALESCE(pa.paid_at, o.created_at)) DESC
     LIMIT $2`,
    [params.since, ORDER_ALERTS_MAX_ITEMS]
  )

  const since = params.since.getTime()
  const wantNew = params.kinds.includes("new_order")
  const wantPaid = params.kinds.includes("paid")
  const alerts: OrderAlertItem[] = []

  for (const row of res.rows) {
    const base = {
      order_id: row.order_id,
      display_id: String(row.display_id),
      amount: toAmount(row.amount),
    }
    if (wantPaid && row.paid_at && new Date(row.paid_at).getTime() > since) {
      alerts.push({ ...base, key: `${row.order_id}:paid`, kind: "paid", occurred_at: toIso(row.paid_at) })
    }
    if (wantNew && new Date(row.created_at).getTime() > since) {
      alerts.push({
        ...base,
        key: `${row.order_id}:new_order`,
        kind: "new_order",
        occurred_at: toIso(row.created_at),
      })
    }
  }

  const serverTime = res.rows[0]?.server_time
  if (serverTime) {
    return { server_time: toIso(serverTime), alerts }
  }
  const now = await pool.query<{ server_time: Date | string }>("SELECT NOW() AS server_time")
  return { server_time: toIso(now.rows[0].server_time), alerts }
}
