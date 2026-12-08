import type {
  AdminCustomerGroupRef,
  AdminCustomerListItem,
  AdminCustomerSegmentFilter,
  CustomerAccountStatus,
  ReturnClaimRecord,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { normalizeIndonesianPhone } from "../notifications/phone-normalizer"

export interface CustomerAggRow {
  id: string
  company_name: string | null
  first_name: string | null
  last_name: string | null
  email: string | null
  phone: string | null
  has_account: boolean
  metadata: Record<string, unknown> | null
  created_at: Date | string
  orders_count: number | string
  paid_orders_count: number | string
  total_spent: number | string
  addresses_count: number | string
  last_order_at: Date | string | null
}

export interface CustomerGroupMemberRow {
  customer_id: string
  id: string
  name: string
}

export interface CustomerOrderRow {
  order_id: string
  display_id: string
  order_status: string
  payment_status: string
  shipping_status: string
  gross_amount: string | number
  item_count: string | number
  courier_name: string | null
  waybill_id: string | null
  created_at: Date | string
}

export const PAID_ORDER_STATUSES = new Set(["settlement", "capture", "paid", "captured"])

export const CUSTOMER_LIST_SQL = `
  WITH order_stats AS (
    SELECT
      o.customer_id,
      COUNT(*)::int AS orders_count,
      COUNT(*) FILTER (
        WHERE LOWER(COALESCE(NULLIF(TRIM(m.payment_status), ''), NULLIF(TRIM(pa.transaction_status), ''), 'awaiting_method'))
          IN ('settlement', 'capture', 'paid', 'captured')
      )::int AS paid_orders_count,
      COALESCE(SUM(
        CASE
          WHEN LOWER(COALESCE(NULLIF(TRIM(m.payment_status), ''), NULLIF(TRIM(pa.transaction_status), ''), 'awaiting_method'))
            IN ('settlement', 'capture', 'paid', 'captured')
          THEN COALESCE(
            pa.gross_amount,
            CASE WHEN (o.metadata->>'gross_amount') ~ '^[0-9]+(\\.[0-9]+)?$' THEN (o.metadata->>'gross_amount')::numeric ELSE 0 END,
            0
          )
          ELSE 0
        END
      ), 0)::bigint AS total_spent,
      MAX(o.created_at) AS last_order_at
    FROM "order" o
    LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
    LEFT JOIN LATERAL (
      SELECT transaction_status, gross_amount
      FROM interdispo_payment_attempts pa
      WHERE pa.order_id = o.id
      ORDER BY pa.attempt_no DESC, pa.created_at DESC
      LIMIT 1
    ) pa ON TRUE
    WHERE o.deleted_at IS NULL
      AND o.is_draft_order = FALSE
      AND o.customer_id IS NOT NULL
    GROUP BY o.customer_id
  ),
  addr_stats AS (
    SELECT customer_id, COUNT(*)::int AS addresses_count
    FROM customer_address
    WHERE deleted_at IS NULL
    GROUP BY customer_id
  )
  SELECT
    c.id, c.company_name, c.first_name, c.last_name, c.email, c.phone,
    c.has_account, c.metadata, c.created_at,
    COALESCE(os.orders_count, 0) AS orders_count,
    COALESCE(os.paid_orders_count, 0) AS paid_orders_count,
    COALESCE(os.total_spent, 0)::text AS total_spent,
    COALESCE(ads.addresses_count, 0) AS addresses_count,
    os.last_order_at
  FROM customer c
  LEFT JOIN order_stats os ON os.customer_id = c.id
  LEFT JOIN addr_stats ads ON ads.customer_id = c.id
  WHERE c.deleted_at IS NULL
  ORDER BY os.last_order_at DESC NULLS LAST, c.created_at DESC
`

export const CUSTOMER_ORDERS_SQL = `
  SELECT
    o.id AS order_id,
    COALESCE(m.display_id, o.custom_display_id, o.display_id::text, o.id) AS display_id,
    o.status AS order_status,
    COALESCE(NULLIF(TRIM(m.payment_status), ''), NULLIF(TRIM(pa.transaction_status), ''), 'awaiting_method') AS payment_status,
    COALESCE(s.status, NULLIF(TRIM(o.metadata->>'shipping_status'), ''), 'awaiting_shipment') AS shipping_status,
    COALESCE(
      pa.gross_amount,
      CASE WHEN (o.metadata->>'gross_amount') ~ '^[0-9]+(\\.[0-9]+)?$' THEN (o.metadata->>'gross_amount')::numeric ELSE 0 END,
      0
    )::text AS gross_amount,
    COALESCE((
      SELECT SUM(oi.quantity)::int
      FROM order_item oi
      WHERE oi.order_id = o.id AND oi.deleted_at IS NULL
    ), 0) AS item_count,
    COALESCE(s.courier_name, NULLIF(TRIM(o.metadata->>'courier_name'), '')) AS courier_name,
    s.waybill_id,
    o.created_at
  FROM "order" o
  LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
  LEFT JOIN LATERAL (
    SELECT transaction_status, gross_amount
    FROM interdispo_payment_attempts pa
    WHERE pa.order_id = o.id
    ORDER BY pa.attempt_no DESC, pa.created_at DESC
    LIMIT 1
  ) pa ON TRUE
  LEFT JOIN LATERAL (
    SELECT courier_name, waybill_id, status
    FROM interdispo_shipments sh
    WHERE sh.order_id = o.id
    ORDER BY sh.created_at DESC
    LIMIT 1
  ) s ON TRUE
  WHERE o.customer_id = $1 AND o.deleted_at IS NULL AND o.is_draft_order = FALSE
  ORDER BY o.created_at DESC
`

export function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

export function getMetaString(meta: Record<string, unknown>, key: string): string | null {
  const val = meta[key]
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : null
}

export function resolveAccountStatus(meta: Record<string, unknown> | null): CustomerAccountStatus {
  return meta?.account_status === "suspended" ? "suspended" : "active"
}

export function toWhatsappE164(phone: string | null | undefined): string | null {
  if (!phone || !phone.trim()) return null
  try {
    return normalizeIndonesianPhone(phone)
  } catch {
    return null
  }
}

export function mapCustomerListItem(
  row: CustomerAggRow,
  groups: AdminCustomerGroupRef[]
): AdminCustomerListItem {
  const email = row.email ?? ""
  const fullName =
    [row.first_name, row.last_name].filter(Boolean).join(" ").trim() || email || "Pelanggan"

  return {
    id: row.id,
    email,
    first_name: row.first_name ?? null,
    last_name: row.last_name ?? null,
    full_name: fullName,
    phone: row.phone ?? null,
    whatsapp_e164: toWhatsappE164(row.phone),
    has_account: Boolean(row.has_account),
    account_status: resolveAccountStatus(row.metadata),
    groups,
    orders_count: Math.max(0, Number(row.orders_count ?? 0)),
    paid_orders_count: Math.max(0, Number(row.paid_orders_count ?? 0)),
    total_spent: Math.max(0, Math.round(Number(row.total_spent ?? 0))),
    addresses_count: Math.max(0, Number(row.addresses_count ?? 0)),
    last_order_at: row.last_order_at ? toIso(row.last_order_at) : null,
    created_at: toIso(row.created_at),
  }
}

export function mapClaimRow(row: Record<string, unknown>): ReturnClaimRecord {
  return {
    id: String(row.id),
    order_id: String(row.order_id),
    display_id: String(row.display_id),
    customer_id: row.customer_id ? String(row.customer_id) : null,
    customer_name: String(row.customer_name ?? ""),
    customer_contact: String(row.customer_contact ?? ""),
    reason: String(row.reason ?? ""),
    description: String(row.description ?? ""),
    unboxing_video_url: String(row.unboxing_video_url ?? ""),
    photo_urls: Array.isArray(row.photo_urls) ? (row.photo_urls as string[]) : [],
    items: Array.isArray(row.items) ? (row.items as ReturnClaimRecord["items"]) : [],
    refund_amount: Math.round(Number(row.refund_amount ?? 0)),
    status: row.status as ReturnClaimRecord["status"],
    reviewer_email: row.reviewer_email ? String(row.reviewer_email) : null,
    review_note: row.review_note ? String(row.review_note) : null,
    reviewed_at: row.reviewed_at ? toIso(row.reviewed_at as Date | string) : null,
    created_at: toIso(row.created_at as Date | string),
    updated_at: toIso(row.updated_at as Date | string),
  }
}

export function normalizeSegment(raw: string | undefined): AdminCustomerSegmentFilter {
  const s = (raw ?? "").trim().toLowerCase()
  if (s === "member" || s === "guest" || s === "suspended") return s
  return "all"
}

export function matchesCustomerFilter(
  item: AdminCustomerListItem,
  segment: AdminCustomerSegmentFilter,
  groupId: string,
  q: string
): boolean {
  if (segment === "member" && !item.has_account) return false
  if (segment === "guest" && item.has_account) return false
  if (segment === "suspended" && item.account_status !== "suspended") return false
  if (groupId && groupId !== "all" && !item.groups.some((g) => g.id === groupId)) {
    return false
  }
  if (!q) return true
  return (
    item.full_name.toLowerCase().includes(q) ||
    item.email.toLowerCase().includes(q) ||
    (item.phone ?? "").toLowerCase().includes(q) ||
    (item.whatsapp_e164 ?? "").toLowerCase().includes(q) ||
    item.id.toLowerCase().includes(q)
  )
}
