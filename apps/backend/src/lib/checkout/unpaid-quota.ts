import type { PoolClient } from "pg"
import { CheckoutError } from "./types"

const DEFAULT_MAX_UNPAID_ORDERS = 3

/**
 * Reads MAX_UNPAID_ORDERS_PER_CUSTOMER (default 3). Returns 0 when explicitly disabled ("0").
 */
export function getMaxUnpaidOrdersPerCustomer(): number {
  const raw = process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER
  if (raw === undefined || raw.trim() === "") {
    return DEFAULT_MAX_UNPAID_ORDERS
  }
  const parsed = Number(raw.trim())
  if (!Number.isFinite(parsed) || parsed < 0) {
    return DEFAULT_MAX_UNPAID_ORDERS
  }
  return Math.floor(parsed)
}

function readHeaderString(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? ""
  return typeof val === "string" ? val : ""
}

function normalizeIp(raw: string): string | null {
  const first = raw.split(",")[0]?.trim() ?? ""
  if (!first || first.toLowerCase() === "unknown") return null
  return first.startsWith("::ffff:") ? first.slice(7) : first
}

/**
 * Extracts the best client IP from proxy headers (Cloudflare / Caddy) or socket fallback.
 */
export function extractClientIp(
  headers: Record<string, string | string[] | undefined> | undefined,
  fallbackIp?: string | null
): string | null {
  if (headers) {
    const cf = normalizeIp(readHeaderString(headers["cf-connecting-ip"]))
    if (cf) return cf
    const xff = normalizeIp(readHeaderString(headers["x-forwarded-for"]))
    if (xff) return xff
    const real = normalizeIp(readHeaderString(headers["x-real-ip"]))
    if (real) return real
  }
  return fallbackIp ? normalizeIp(fallbackIp) : null
}

/**
 * PRD NFR / DO-5: limits active unpaid orders (awaiting_method/pending, unexpired, not canceled)
 * per customer identity (phone/email/customerId) AND per client IP to prevent stock hoarding.
 */
export async function assertUnpaidOrderQuota(
  client: PoolClient,
  params: {
    phone?: string
    email?: string
    customerId?: string | null
    clientIp?: string | null
  }
): Promise<void> {
  const limit = getMaxUnpaidOrdersPerCustomer()
  if (limit <= 0) {
    return
  }

  const phone = (params.phone ?? "").trim()
  const email = (params.email ?? "").trim().toLowerCase()
  const customerId = (params.customerId ?? "").trim()
  const clientIp = (params.clientIp ?? "").trim()

  let activeCustomerUnpaid = 0
  if (phone || email || customerId) {
    const res = await client.query<{ cnt: string | number }>(
      `SELECT COUNT(*)::int AS cnt
       FROM interdispo_order_meta m
       JOIN "order" o ON o.id = m.order_id
       WHERE m.payment_status IN ('awaiting_method', 'pending')
         AND o.deleted_at IS NULL
         AND o.status <> 'canceled'
         AND (m.expires_at IS NULL OR m.expires_at > NOW())
         AND (
           ($1 <> '' AND LOWER(m.customer_contact) = LOWER($1))
           OR ($2 <> '' AND LOWER(o.email) = LOWER($2))
           OR ($3 <> '' AND o.customer_id = $3)
         )`,
      [phone, email, customerId]
    )
    activeCustomerUnpaid = Number(res.rows[0]?.cnt ?? 0)
  }

  let activeIpUnpaid = 0
  if (clientIp) {
    const ipRes = await client.query<{ cnt: string | number }>(
      `SELECT COUNT(*)::int AS cnt
       FROM interdispo_order_meta m
       JOIN "order" o ON o.id = m.order_id
       WHERE m.payment_status IN ('awaiting_method', 'pending')
         AND o.deleted_at IS NULL
         AND o.status <> 'canceled'
         AND (m.expires_at IS NULL OR m.expires_at > NOW())
         AND o.metadata->>'client_ip' = $1`,
      [clientIp]
    )
    activeIpUnpaid = Number(ipRes.rows[0]?.cnt ?? 0)
  }

  if (activeCustomerUnpaid >= limit || activeIpUnpaid >= limit) {
    throw new CheckoutError(
      429,
      "TOO_MANY_UNPAID_ORDERS",
      `Batas maksimal ${limit} pesanan yang belum dibayar telah tercapai. Selesaikan atau batalkan pesanan sebelumnya terlebih dahulu.`,
      { limit, activeCustomerUnpaid, activeIpUnpaid }
    )
  }
}
