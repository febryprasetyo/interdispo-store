import type {
  BiteshipShipmentDestinationSnapshot,
  BiteshipTrackingEvent,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { getAdminOrderPoints } from "../loyalty/admin-service"
import {
  type AdminInterdispoOrderCounts,
  type AdminInterdispoOrderDetail,
  type AdminInterdispoOrderItem,
  type AdminInterdispoOrderListResponse,
  CheckoutError,
} from "./types"

interface AdminOrderJoinedRow {
  order_id: string
  display_id: string
  order_status: string
  customer_email: string | null
  order_created_at: Date | string
  order_metadata: Record<string, unknown> | null
  meta_payment_status: string | null
  meta_payment_mode: ProviderMode | null
  meta_shipping_mode: ProviderMode | null
  meta_customer_contact: string | null
  meta_expires_at: Date | string | null
  addr_first_name: string | null
  addr_last_name: string | null
  addr_phone: string | null
  addr_address_1: string | null
  addr_address_2: string | null
  addr_city: string | null
  addr_province: string | null
  addr_postal_code: string | null
  addr_metadata: Record<string, unknown> | null
  item_count: string | number
  payment_channel: string | null
  payment_transaction_status: string | null
  midtrans_order_id: string | null
  payment_transaction_id: string | null
  payment_gross_amount: string | number | null
  payment_expires_at: Date | string | null
  payment_settled_at: Date | string | null
  biteship_order_id: string | null
  waybill_id: string | null
  shipment_courier_code: string | null
  shipment_courier_service_code: string | null
  shipment_courier_name: string | null
  shipment_service_name: string | null
  shipment_shipping_fee: string | number | null
  shipment_insurance_fee: string | number | null
  shipment_status: string | null
  shipment_destination_snapshot: BiteshipShipmentDestinationSnapshot | null
  shipment_tracking_history: BiteshipTrackingEvent[] | null
  shipment_delivered_at: Date | string | null
  label_printed_at: Date | string | null
  label_print_count: number | null
}

const ADMIN_ORDERS_BASE_SELECT = `
  SELECT
    o.id AS order_id,
    COALESCE(m.display_id, o.custom_display_id, o.display_id::text, o.id) AS display_id,
    o.status AS order_status,
    o.email AS customer_email,
    o.created_at AS order_created_at,
    o.metadata AS order_metadata,
    m.payment_status AS meta_payment_status,
    m.payment_mode AS meta_payment_mode,
    m.shipping_mode AS meta_shipping_mode,
    m.customer_contact AS meta_customer_contact,
    m.expires_at AS meta_expires_at,
    oa.first_name AS addr_first_name,
    oa.last_name AS addr_last_name,
    oa.phone AS addr_phone,
    oa.address_1 AS addr_address_1,
    oa.address_2 AS addr_address_2,
    oa.city AS addr_city,
    oa.province AS addr_province,
    oa.postal_code AS addr_postal_code,
    oa.metadata AS addr_metadata,
    COALESCE((
      SELECT SUM(oi.quantity)::int
      FROM order_item oi
      WHERE oi.order_id = o.id AND oi.deleted_at IS NULL
    ), 0) AS item_count,
    pa.channel AS payment_channel,
    pa.transaction_status AS payment_transaction_status,
    pa.midtrans_order_id,
    pa.transaction_id AS payment_transaction_id,
    pa.gross_amount AS payment_gross_amount,
    pa.expires_at AS payment_expires_at,
    pa.settled_at AS payment_settled_at,
    s.biteship_order_id,
    s.waybill_id,
    s.courier_code AS shipment_courier_code,
    s.courier_service_code AS shipment_courier_service_code,
    s.courier_name AS shipment_courier_name,
    s.service_name AS shipment_service_name,
    s.shipping_fee AS shipment_shipping_fee,
    s.insurance_fee AS shipment_insurance_fee,
    s.status AS shipment_status,
    s.destination_snapshot AS shipment_destination_snapshot,
    s.tracking_history AS shipment_tracking_history,
    s.delivered_at AS shipment_delivered_at,
    s.label_printed_at,
    s.label_print_count
  FROM "order" o
  LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
  LEFT JOIN order_address oa ON oa.id = o.shipping_address_id AND oa.deleted_at IS NULL
  LEFT JOIN LATERAL (
    SELECT channel, transaction_status, midtrans_order_id, transaction_id, gross_amount, expires_at, settled_at
    FROM interdispo_payment_attempts pa
    WHERE pa.order_id = o.id
    ORDER BY pa.attempt_no DESC, pa.created_at DESC
    LIMIT 1
  ) pa ON TRUE
  LEFT JOIN LATERAL (
    SELECT
      biteship_order_id,
      waybill_id,
      courier_code,
      courier_service_code,
      courier_name,
      service_name,
      shipping_fee,
      insurance_fee,
      status,
      destination_snapshot,
      tracking_history,
      delivered_at,
      label_printed_at,
      label_print_count
    FROM interdispo_shipments sh
    WHERE sh.order_id = o.id
    ORDER BY sh.created_at DESC
    LIMIT 1
  ) s ON TRUE
  WHERE o.deleted_at IS NULL AND o.is_draft_order = FALSE
`

function toIsoOrNull(val: Date | string | null | undefined): string | null {
  if (!val) return null
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString()
}

function getMetaString(meta: Record<string, unknown>, key: string): string | null {
  const val = meta[key]
  return typeof val === "string" && val.trim().length > 0 ? val : null
}

function resolvePaymentStatus(row: AdminOrderJoinedRow): string {
  if (row.meta_payment_status && row.meta_payment_status.trim().length > 0) {
    return row.meta_payment_status.trim()
  }
  if (row.payment_transaction_status && row.payment_transaction_status.trim().length > 0) {
    return row.payment_transaction_status.trim()
  }
  return "awaiting_method"
}

function isPaidStatus(paymentStatus: string): boolean {
  return paymentStatus === "settlement" || paymentStatus === "capture"
}

function isPendingPaymentStatus(paymentStatus: string): boolean {
  return paymentStatus === "pending" || paymentStatus === "awaiting_method"
}

function isShippedStatus(shippingStatus: string): boolean {
  return shippingStatus !== "awaiting_shipment" && shippingStatus !== "cancelled"
}

function mapRowToOrderItem(row: AdminOrderJoinedRow): AdminInterdispoOrderItem {
  const meta = row.order_metadata ?? {}
  const addrName = [row.addr_first_name, row.addr_last_name].filter(Boolean).join(" ").trim()
  const customerName = addrName || getMetaString(meta, "customer_name") || "Pelanggan"
  const customerPhone =
    row.addr_phone || getMetaString(meta, "customer_phone") || row.meta_customer_contact || null

  const paymentStatus = resolvePaymentStatus(row)
  const shippingStatus =
    row.shipment_status ?? getMetaString(meta, "shipping_status") ?? "awaiting_shipment"

  return {
    order_id: row.order_id,
    display_id: row.display_id,
    order_status: row.order_status,
    payment_status: paymentStatus,
    payment_channel: row.payment_channel ?? null,
    midtrans_order_id: row.midtrans_order_id ?? null,
    shipping_status: shippingStatus,
    courier_name: row.shipment_courier_name ?? getMetaString(meta, "courier_name"),
    service_name: row.shipment_service_name ?? getMetaString(meta, "service_name"),
    waybill_id: row.waybill_id ?? null,
    label_printed_at: toIsoOrNull(row.label_printed_at),
    label_print_count: Math.max(0, Number(row.label_print_count ?? 0)),
    gross_amount: Math.round(Number(row.payment_gross_amount ?? meta.gross_amount ?? 0)),
    customer_name: customerName,
    customer_email: row.customer_email ?? null,
    customer_phone: customerPhone,
    item_count: Math.max(0, Number(row.item_count ?? 0)),
    created_at: toIsoOrNull(row.order_created_at) ?? new Date().toISOString(),
    expires_at: toIsoOrNull(row.meta_expires_at ?? row.payment_expires_at),
    settled_at: toIsoOrNull(row.payment_settled_at),
  }
}

function mapRowToOrderDetail(row: AdminOrderJoinedRow): AdminInterdispoOrderDetail {
  const base = mapRowToOrderItem(row)
  const meta = row.order_metadata ?? {}
  const addrMeta = row.addr_metadata ?? {}

  const destinationSnapshot: BiteshipShipmentDestinationSnapshot | null =
    row.shipment_destination_snapshot ??
    (row.addr_address_1 || getMetaString(meta, "street_address")
      ? {
          recipientName: base.customer_name,
          recipientPhone: base.customer_phone ?? "",
          streetAddress: row.addr_address_1 || getMetaString(meta, "street_address") || "",
          city: row.addr_city || getMetaString(meta, "city") || "",
          district:
            (typeof addrMeta.district === "string" ? addrMeta.district : null) ||
            getMetaString(meta, "district") ||
            "",
          province: row.addr_province || getMetaString(meta, "province") || "",
          postalCode: row.addr_postal_code || getMetaString(meta, "postal_code") || "",
          pinpointNote: row.addr_address_2 || getMetaString(meta, "pinpoint_note"),
        }
      : null)

  return {
    ...base,
    payment_mode: row.meta_payment_mode ?? null,
    shipping_mode: row.meta_shipping_mode ?? null,
    biteship_order_id: row.biteship_order_id ?? null,
    courier_code: row.shipment_courier_code ?? getMetaString(meta, "courier_code"),
    courier_service_code:
      row.shipment_courier_service_code ?? getMetaString(meta, "courier_service_code"),
    subtotal: Math.round(Number(meta.subtotal ?? 0)),
    discount_amount: Math.round(Number(meta.discount_amount ?? 0)),
    shipping_fee: Math.round(Number(row.shipment_shipping_fee ?? meta.shipping_fee ?? 0)),
    insurance_fee: Math.round(Number(row.shipment_insurance_fee ?? meta.insurance_fee ?? 0)),
    delivered_at: toIsoOrNull(row.shipment_delivered_at),
    transaction_id: row.payment_transaction_id ?? null,
    destination_snapshot: destinationSnapshot,
    tracking_history: Array.isArray(row.shipment_tracking_history)
      ? row.shipment_tracking_history
      : [],
  }
}

function matchesPaymentStatusFilter(item: AdminInterdispoOrderItem, filter: string): boolean {
  const f = filter.trim().toLowerCase()
  if (!f || f === "all" || f === "semua") return true
  if (f === "paid" || f === "lunas") return isPaidStatus(item.payment_status)
  if (f === "pending") return isPendingPaymentStatus(item.payment_status)
  if (f === "awaiting_shipment") {
    return isPaidStatus(item.payment_status) && item.shipping_status === "awaiting_shipment"
  }
  if (f === "shipped") return isShippedStatus(item.shipping_status)
  return item.payment_status.toLowerCase() === f
}

/**
 * Lists Interdispo store orders joined with payment attempts and shipments,
 * returning real counts and supporting ?q= and ?payment_status= filters.
 */
export async function listAdminInterdispoOrders(params?: {
  q?: string
  payment_status?: string
}): Promise<AdminInterdispoOrderListResponse> {
  const res = await getPgPool().query<AdminOrderJoinedRow>(
    `${ADMIN_ORDERS_BASE_SELECT}
     ORDER BY o.created_at DESC`
  )

  const allOrders = res.rows.map(mapRowToOrderItem)

  const counts: AdminInterdispoOrderCounts = {
    all: allOrders.length,
    paid: allOrders.filter((o) => isPaidStatus(o.payment_status)).length,
    pending: allOrders.filter((o) => isPendingPaymentStatus(o.payment_status)).length,
    awaiting_shipment: allOrders.filter(
      (o) => isPaidStatus(o.payment_status) && o.shipping_status === "awaiting_shipment"
    ).length,
    shipped: allOrders.filter((o) => isShippedStatus(o.shipping_status)).length,
  }

  const q = (params?.q ?? "").trim().toLowerCase()
  const paymentFilter = params?.payment_status ?? ""

  const orders = allOrders.filter((item) => {
    if (paymentFilter && !matchesPaymentStatusFilter(item, paymentFilter)) {
      return false
    }
    if (!q) return true
    return (
      item.display_id.toLowerCase().includes(q) ||
      item.order_id.toLowerCase().includes(q) ||
      item.customer_name.toLowerCase().includes(q) ||
      (item.customer_email ?? "").toLowerCase().includes(q) ||
      (item.customer_phone ?? "").toLowerCase().includes(q) ||
      (item.midtrans_order_id ?? "").toLowerCase().includes(q) ||
      (item.waybill_id ?? "").toLowerCase().includes(q) ||
      (item.courier_name ?? "").toLowerCase().includes(q)
    )
  })

  return { orders, counts }
}

/**
 * Retrieves a single Interdispo order detail by order_id or display_id
 * for the admin order detail widget.
 */
export async function getAdminInterdispoOrderById(
  idOrDisplayId: string
): Promise<AdminInterdispoOrderDetail> {
  const key = idOrDisplayId.trim()
  if (!key) {
    throw new CheckoutError(400, "INVALID_ORDER_ID", "ID pesanan wajib diisi.")
  }

  const res = await getPgPool().query<AdminOrderJoinedRow>(
    `${ADMIN_ORDERS_BASE_SELECT}
       AND (o.id = $1 OR m.display_id = $1 OR o.custom_display_id = $1)
     LIMIT 1`,
    [key]
  )

  const row = res.rows[0]
  if (!row) {
    throw new CheckoutError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
  }

  const detail = mapRowToOrderDetail(row)
  detail.points = await getAdminOrderPoints(detail.order_id)
  return detail
}
