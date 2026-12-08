import type {
  BiteshipShipmentRecord,
  BiteshipTrackingEvent,
  GuestOrderItemSummary,
  ReturnClaimRecord,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getStoreBrandingPolicies } from "../cms/unification-store"
import { getPgPool } from "../db"
import { getOrderPointsMap } from "../loyalty"
import { type ShipmentDbRow, getShippingProvider, mapShipmentRow } from "../providers/biteship"
import {
  AccountError,
  type AccountOrderDetail,
  type AccountOrderSummary,
  type AccountPaymentAttemptSummary,
} from "./types"

interface OrderRow {
  order_id: string
  display_id: string
  order_status: string
  payment_status: string | null
  created_at: Date | string
  metadata: Record<string, unknown> | null
  shipping_address_id: string | null
}

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString()
}

function mapClaimRow(row: Record<string, unknown>): ReturnClaimRecord {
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

async function fetchOrderItemsMap(
  orderIds: string[]
): Promise<Map<string, GuestOrderItemSummary[]>> {
  const map = new Map<string, GuestOrderItemSummary[]>()
  if (orderIds.length === 0) return map

  const res = await getPgPool().query<{
    order_id: string
    id: string
    title: string
    variant_title: string | null
    variant_sku: string | null
    quantity: string
    unit_price: string
    thumbnail: string | null
  }>(
    `SELECT oi.order_id, oli.id, oli.title, oli.variant_title, oli.variant_sku,
            oi.quantity::text, oli.unit_price::text, oli.thumbnail
     FROM order_item oi
     JOIN order_line_item oli ON oli.id = oi.item_id
     WHERE oi.order_id = ANY($1::text[]) AND oi.deleted_at IS NULL AND oli.deleted_at IS NULL`,
    [orderIds]
  )

  for (const r of res.rows) {
    const qty = Math.max(1, Math.round(Number(r.quantity)))
    const unitPrice = Math.round(Number(r.unit_price))
    const list = map.get(r.order_id) ?? []
    list.push({
      id: r.id,
      title: r.title,
      variant_title: r.variant_title,
      sku: r.variant_sku ?? "",
      quantity: qty,
      unit_price: unitPrice,
      subtotal: qty * unitPrice,
      thumbnail: r.thumbnail,
    })
    map.set(r.order_id, list)
  }
  return map
}

async function fetchLatestAttemptsMap(
  orderIds: string[]
): Promise<Map<string, AccountPaymentAttemptSummary>> {
  const map = new Map<string, AccountPaymentAttemptSummary>()
  if (orderIds.length === 0) return map

  const res = await getPgPool().query<{
    order_id: string
    id: string
    channel: string
    payment_type: string
    transaction_status: string
    gross_amount: string
    expires_at: Date | string
    settled_at: Date | string | null
  }>(
    `SELECT DISTINCT ON (order_id)
       order_id, id, channel, payment_type, transaction_status,
       gross_amount::text, expires_at, settled_at
     FROM interdispo_payment_attempts
     WHERE order_id = ANY($1::text[])
     ORDER BY order_id, attempt_no DESC`,
    [orderIds]
  )

  for (const r of res.rows) {
    map.set(r.order_id, {
      id: r.id,
      channel: r.channel,
      payment_type: r.payment_type,
      transaction_status: r.transaction_status,
      gross_amount: Math.round(Number(r.gross_amount)),
      expires_at: toIso(r.expires_at),
      settled_at: r.settled_at ? toIso(r.settled_at) : null,
    })
  }
  return map
}

async function fetchLatestShipmentsMap(
  orderIds: string[]
): Promise<Map<string, BiteshipShipmentRecord>> {
  const map = new Map<string, BiteshipShipmentRecord>()
  if (orderIds.length === 0) return map

  const res = await getPgPool().query<ShipmentDbRow>(
    `SELECT DISTINCT ON (order_id) *
     FROM interdispo_shipments
     WHERE order_id = ANY($1::text[])
     ORDER BY order_id, created_at DESC`,
    [orderIds]
  )

  for (const r of res.rows) {
    map.set(r.order_id, mapShipmentRow(r))
  }
  return map
}

function buildOrderSummary(
  row: OrderRow,
  items: GuestOrderItemSummary[],
  attempt: AccountPaymentAttemptSummary | null,
  shipment: BiteshipShipmentRecord | null,
  returnClaimWindowHours: number
): AccountOrderSummary {
  const meta = row.metadata ?? {}
  const deliveredAtMs = shipment?.delivered_at ? new Date(shipment.delivered_at).getTime() : NaN
  const returnEligible =
    shipment?.status === "delivered" &&
    Number.isFinite(deliveredAtMs) &&
    Date.now() - deliveredAtMs <= returnClaimWindowHours * 60 * 60 * 1000

  const subtotal = Math.round(
    Number(meta.subtotal ?? items.reduce((sum, item) => sum + item.subtotal, 0))
  )
  const discountAmount = Math.round(Number(meta.discount_amount ?? 0))
  const pointsDiscountAmount = Math.round(Number(meta.points_discount_amount ?? 0))
  const shippingFee = Math.round(Number(shipment?.shipping_fee ?? meta.shipping_fee ?? 0))
  const insuranceFee = Math.round(Number(shipment?.insurance_fee ?? meta.insurance_fee ?? 0))
  const grossAmount = Math.round(
    Number(meta.gross_amount ?? Math.max(0, subtotal - discountAmount - pointsDiscountAmount + shippingFee + insuranceFee))
  )

  return {
    orderId: row.order_id,
    displayId: row.display_id,
    status: row.order_status,
    paymentStatus: row.payment_status ?? attempt?.transaction_status ?? "awaiting_method",
    shippingStatus: shipment?.status ?? "awaiting_shipment",
    createdAt: toIso(row.created_at),
    subtotal,
    discountAmount,
    pointsDiscountAmount,
    shippingFee,
    insuranceFee,
    grossAmount,
    courierName:
      shipment?.courier_name ?? (typeof meta.courier_name === "string" ? meta.courier_name : ""),
    serviceName:
      shipment?.service_name ?? (typeof meta.service_name === "string" ? meta.service_name : ""),
    waybillId: shipment?.waybill_id ?? null,
    deliveredAt: shipment?.delivered_at ?? null,
    returnEligible,
    returnClaimWindowHours,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    items,
    paymentAttempt: attempt,
    shipment,
  }
}

export async function listCustomerOrders(customerId: string): Promise<AccountOrderSummary[]> {
  const pool = getPgPool()
  const [ordersRes, brandingPolicies] = await Promise.all([
    pool.query<OrderRow>(
      `SELECT o.id AS order_id,
              COALESCE(m.display_id, o.custom_display_id, o.display_id::text) AS display_id,
              o.status::text AS order_status,
              m.payment_status,
              o.created_at,
              o.metadata,
              o.shipping_address_id
       FROM "order" o
       LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
       WHERE o.customer_id = $1 AND o.deleted_at IS NULL AND o.is_draft_order = FALSE
       ORDER BY o.created_at DESC
       LIMIT 100`,
      [customerId]
    ),
    getStoreBrandingPolicies(),
  ])

  const orderIds = ordersRes.rows.map((r) => r.order_id)
  const [itemsMap, attemptsMap, shipmentsMap, pointsMap] = await Promise.all([
    fetchOrderItemsMap(orderIds),
    fetchLatestAttemptsMap(orderIds),
    fetchLatestShipmentsMap(orderIds),
    getOrderPointsMap(orderIds),
  ])

  const returnClaimWindowHours = brandingPolicies.businessRules.returnClaimWindowHours || 72

  return ordersRes.rows.map((row) => ({
    ...buildOrderSummary(
      row,
      itemsMap.get(row.order_id) ?? [],
      attemptsMap.get(row.order_id) ?? null,
      shipmentsMap.get(row.order_id) ?? null,
      returnClaimWindowHours
    ),
    pointsEarned: pointsMap.get(row.order_id) ?? null,
  }))
}

export async function getCustomerOrderDetail(
  customerId: string,
  displayIdInput: string
): Promise<AccountOrderDetail> {
  const pool = getPgPool()
  const displayId = displayIdInput.trim().toUpperCase()
  const [orderRes, brandingPolicies] = await Promise.all([
    pool.query<OrderRow>(
      `SELECT o.id AS order_id,
              COALESCE(m.display_id, o.custom_display_id, o.display_id::text) AS display_id,
              o.status::text AS order_status,
              m.payment_status,
              o.created_at,
              o.metadata,
              o.shipping_address_id
       FROM "order" o
       LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
       WHERE o.customer_id = $1
         AND UPPER(COALESCE(m.display_id, o.custom_display_id, o.display_id::text)) = $2
         AND o.deleted_at IS NULL
       LIMIT 1`,
      [customerId, displayId]
    ),
    getStoreBrandingPolicies(),
  ])

  const row = orderRes.rows[0]
  if (!row) {
    throw new AccountError(404, "ORDER_NOT_FOUND", `Pesanan ${displayId} tidak ditemukan.`)
  }

  const [itemsMap, attemptsMap, shipmentsMap, addrRes, claimsRes] = await Promise.all([
    fetchOrderItemsMap([row.order_id]),
    fetchLatestAttemptsMap([row.order_id]),
    fetchLatestShipmentsMap([row.order_id]),
    row.shipping_address_id
      ? pool.query<{
          first_name: string | null
          last_name: string | null
          address_1: string | null
          city: string | null
          province: string | null
          postal_code: string | null
        }>(
          `SELECT first_name, last_name, address_1, city, province, postal_code
           FROM order_address WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
          [row.shipping_address_id]
        )
      : Promise.resolve({ rows: [] }),
    pool.query<Record<string, unknown>>(
      `SELECT * FROM interdispo_return_claims WHERE order_id = $1 ORDER BY created_at DESC`,
      [row.order_id]
    ),
  ])

  const shipment = shipmentsMap.get(row.order_id) ?? null
  let trackingHistory: BiteshipTrackingEvent[] = shipment?.tracking_history ?? []
  if (shipment) {
    try {
      const liveTracking = await getShippingProvider().getTracking(
        shipment.biteship_order_id ?? shipment.id
      )
      if (liveTracking.length > 0) {
        trackingHistory = liveTracking
      }
    } catch {
      // Keep stored tracking_history if live query fails
    }
  }

  const returnClaimWindowHours = brandingPolicies.businessRules.returnClaimWindowHours || 72
  const summary = buildOrderSummary(
    row,
    itemsMap.get(row.order_id) ?? [],
    attemptsMap.get(row.order_id) ?? null,
    shipment,
    returnClaimWindowHours
  )

  const addr = addrRes.rows[0]
  const meta = row.metadata ?? {}
  const customerName =
    [addr?.first_name, addr?.last_name].filter(Boolean).join(" ").trim() ||
    (typeof meta.customer_name === "string" ? meta.customer_name : "Pelanggan Interdispo")
  const shippingSummary = addr
    ? [addr.address_1, addr.city, addr.province, addr.postal_code].filter(Boolean).join(", ")
    : typeof meta.shipping_summary === "string"
      ? meta.shipping_summary
      : ""

  const pointsMap = await getOrderPointsMap([row.order_id])

  return {
    ...summary,
    pointsEarned: pointsMap.get(row.order_id) ?? null,
    customerName,
    shippingSummary,
    tracking_history: trackingHistory,
    returnClaims: claimsRes.rows.map(mapClaimRow),
  }
}
