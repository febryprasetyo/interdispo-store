import type { BiteshipTrackingEvent } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { rbacFetch } from "../../lib/admin-access"
import type { AdminStatusTone } from "../ui"
import type { AdminShippingItem } from "../shipping/types"
import { formatOrderDisplayId, type InterdispoOrderItem } from "./interdispo-orders-helpers"

export interface OrderLineItem {
  id: string
  title: string
  subtitle?: string | null
  thumbnail?: string | null
  variant_title?: string | null
  variant_sku?: string | null
  quantity: number
  unit_price: number
  subtotal: number
  total: number
  variant?: {
    id?: string
    title?: string | null
    sku?: string | null
    product?: { id?: string; title?: string | null; thumbnail?: string | null } | null
  } | null
}

export interface OrderAddress {
  id?: string
  first_name?: string | null
  last_name?: string | null
  company?: string | null
  phone?: string | null
  address_1?: string | null
  address_2?: string | null
  city?: string | null
  province?: string | null
  postal_code?: string | null
  country_code?: string | null
  metadata?: Record<string, unknown> | null
}

export interface OrderCustomerSummary {
  id: string
  email?: string | null
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
}

export interface OrderPaymentRefund {
  id: string
  amount: number
  note?: string | null
  reason?: string | null
  created_at?: string | null
}

export interface OrderPaymentRecord {
  id: string
  amount: number
  captured_at?: string | null
  canceled_at?: string | null
  provider_id?: string | null
  created_at?: string | null
  refunds?: OrderPaymentRefund[] | null
}

export interface OrderPaymentCollection {
  id: string
  status?: string | null
  amount?: number | null
  captured_amount?: number | null
  refunded_amount?: number | null
  payments?: OrderPaymentRecord[] | null
}

export interface OrderShippingMethod {
  id?: string
  name?: string | null
  amount?: number | null
  shipping_option_id?: string | null
}

export interface OrderFulfillment {
  id: string
  packed_at?: string | null
  shipped_at?: string | null
  delivered_at?: string | null
  canceled_at?: string | null
  created_at?: string | null
  labels?: Array<{
    id?: string
    tracking_number?: string | null
    tracking_url?: string | null
    label_url?: string | null
  }> | null
}

export interface OrderSummaryTotals {
  paid_total?: number
  refunded_total?: number
  current_order_total?: number
  original_order_total?: number
}

interface RawCoreOrder {
  id: string
  display_id?: string | number | null
  status?: string | null
  payment_status?: string | null
  fulfillment_status?: string | null
  email?: string | null
  currency_code?: string | null
  created_at?: string | null
  updated_at?: string | null
  canceled_at?: string | null
  subtotal?: number | null
  discount_total?: number | null
  shipping_total?: number | null
  tax_total?: number | null
  total?: number | null
  items?: OrderLineItem[] | null
  shipping_address?: OrderAddress | null
  billing_address?: OrderAddress | null
  customer?: OrderCustomerSummary | null
  shipping_methods?: OrderShippingMethod[] | null
  payment_collections?: OrderPaymentCollection[] | null
  fulfillments?: OrderFulfillment[] | null
  summary?: OrderSummaryTotals | null
  metadata?: Record<string, unknown> | null
}

export interface OrderDetailRecord {
  id: string
  displayId: string
  rawDisplayId: string | number | null
  status: string
  paymentStatus: string
  fulfillmentStatus: string
  email: string | null
  currencyCode: string
  createdAt: string | null
  updatedAt: string | null
  canceledAt: string | null
  subtotal: number
  discountTotal: number
  shippingTotal: number
  taxTotal: number
  total: number
  items: OrderLineItem[]
  shippingAddress: OrderAddress | null
  billingAddress: OrderAddress | null
  customer: OrderCustomerSummary | null
  shippingMethods: OrderShippingMethod[]
  paymentCollections: OrderPaymentCollection[]
  fulfillments: OrderFulfillment[]
  summary: OrderSummaryTotals | null
  metadata: Record<string, unknown> | null
  interdispo: InterdispoOrderItem | null
  trackingHistory: BiteshipTrackingEvent[]
  deliveredAt: string | null
  waybillId: string | null
  trackingUrl: string | null
  courierLabel: string | null
}

export interface RefundablePaymentTarget {
  paymentId: string
  capturedAmount: number
  refundedAmount: number
  maxRefundable: number
}

export interface OrderTimelineEntry {
  id: string
  title: string
  detail?: string
  timestamp: string | null
  active?: boolean
}

const ORDER_DETAIL_FIELDS = [
  "id", "display_id", "status", "payment_status", "fulfillment_status",
  "email", "currency_code", "created_at", "updated_at", "canceled_at",
  "subtotal", "discount_total", "shipping_total", "tax_total", "total",
  "*items", "*items.variant", "*items.variant.product",
  "*shipping_address", "*billing_address", "*customer", "*shipping_methods",
  "*payment_collections", "*payment_collections.payments",
  "*payment_collections.payments.refunds", "*fulfillments",
  "*fulfillments.labels", "*summary", "metadata",
].join(",")

const toNumber = (val: unknown): number => {
  const num = Number(val)
  return Number.isFinite(num) ? num : 0
}

const readMetaString = (
  metadata: Record<string, unknown> | null | undefined,
  key: string
): string | null => {
  const raw = metadata?.[key]
  return typeof raw === "string" && raw.trim() ? raw.trim() : null
}

async function fetchCoreOrder(orderId: string): Promise<RawCoreOrder> {
  const url = `/admin/orders/${encodeURIComponent(orderId)}?fields=${encodeURIComponent(ORDER_DETAIL_FIELDS)}`
  const res = await rbacFetch(url)
  const payload = (await res.json().catch(() => ({}))) as { order?: RawCoreOrder; message?: string }
  if (!res.ok || !payload.order) {
    throw new Error(payload.message ?? "Gagal memuat detail pesanan.")
  }
  return payload.order
}

async function fetchInterdispoOrderMeta(orderId: string): Promise<InterdispoOrderItem | null> {
  try {
    const res = await rbacFetch(`/admin/orders/interdispo/${encodeURIComponent(orderId)}`)
    if (res.status === 404 || !res.ok) return null
    const payload = (await res.json().catch(() => ({}))) as {
      order?: InterdispoOrderItem
    } & Partial<InterdispoOrderItem>
    return payload.order ?? (payload.order_id || payload.id ? (payload as InterdispoOrderItem) : null)
  } catch {
    return null
  }
}

async function fetchShipmentTracking(orderId: string): Promise<AdminShippingItem | null> {
  try {
    const res = await rbacFetch(`/admin/shipping?q=${encodeURIComponent(orderId)}`)
    if (!res.ok) return null
    const payload = (await res.json().catch(() => ({}))) as { shipments?: AdminShippingItem[] }
    return (Array.isArray(payload.shipments) ? payload.shipments : []).find(
      (item) => item.order_id === orderId
    ) ?? null
  } catch {
    return null
  }
}

/** Fetch and merge full order details, local payment/shipping metadata, and tracking events. */
export async function fetchOrderDetailApi(orderId: string): Promise<OrderDetailRecord> {
  const [core, interdispo, shipment] = await Promise.all([
    fetchCoreOrder(orderId),
    fetchInterdispoOrderMeta(orderId),
    fetchShipmentTracking(orderId),
  ])

  const fulfillments = Array.isArray(core.fulfillments) ? core.fulfillments : []
  const firstLabel = fulfillments.flatMap((f) => f.labels ?? [])[0] ?? null
  const shippingMethods = Array.isArray(core.shipping_methods) ? core.shipping_methods : []

  const waybillId =
    interdispo?.waybill_id ||
    shipment?.waybill_id ||
    firstLabel?.tracking_number ||
    readMetaString(core.metadata, "biteship_waybill") ||
    null

  const trackingUrl =
    firstLabel?.tracking_url || readMetaString(core.metadata, "biteship_tracking_url") || null

  const courierName =
    interdispo?.courier_name ||
    shipment?.courier_name ||
    readMetaString(core.metadata, "biteship_courier") ||
    shippingMethods[0]?.name ||
    null
  const serviceName = interdispo?.service_name || shipment?.service_name || null
  const courierLabel = courierName
    ? `${courierName}${serviceName ? ` • ${serviceName}` : ""}`
    : null

  const items: OrderLineItem[] = (Array.isArray(core.items) ? core.items : []).map((item) => {
    const qty = toNumber(item.quantity)
    const unitPrice = toNumber(item.unit_price)
    const subtotal = item.subtotal !== undefined ? toNumber(item.subtotal) : qty * unitPrice
    const total = item.total !== undefined ? toNumber(item.total) : subtotal
    return { ...item, quantity: qty, unit_price: unitPrice, subtotal, total }
  })

  return {
    id: core.id,
    displayId: formatOrderDisplayId(core.display_id ?? interdispo?.display_id, core.id),
    rawDisplayId: core.display_id ?? interdispo?.display_id ?? null,
    status: core.status ?? "pending",
    paymentStatus: interdispo?.payment_status ?? core.payment_status ?? "pending",
    fulfillmentStatus: core.fulfillment_status ?? "not_fulfilled",
    email: core.email ?? core.customer?.email ?? interdispo?.customer_email ?? null,
    currencyCode: (core.currency_code ?? "idr").toUpperCase(),
    createdAt: core.created_at ?? interdispo?.created_at ?? null,
    updatedAt: core.updated_at ?? null,
    canceledAt: core.canceled_at ?? null,
    subtotal: toNumber(core.subtotal),
    discountTotal: toNumber(core.discount_total),
    shippingTotal: toNumber(core.shipping_total),
    taxTotal: toNumber(core.tax_total),
    total:
      toNumber(core.total) ||
      toNumber(core.summary?.current_order_total) ||
      toNumber(interdispo?.gross_amount),
    items,
    shippingAddress: core.shipping_address ?? null,
    billingAddress: core.billing_address ?? null,
    customer: core.customer ?? null,
    shippingMethods,
    paymentCollections: Array.isArray(core.payment_collections) ? core.payment_collections : [],
    fulfillments,
    summary: core.summary ?? null,
    metadata: core.metadata ?? null,
    interdispo,
    trackingHistory: Array.isArray(shipment?.tracking_history) ? shipment.tracking_history : [],
    deliveredAt: shipment?.delivered_at ?? null,
    waybillId,
    trackingUrl,
    courierLabel,
  }
}

/** Cancel an active order via POST /admin/orders/:id/cancel. */
export async function cancelOrderApi(orderId: string): Promise<void> {
  const res = await rbacFetch(`/admin/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  })
  const payload = (await res.json().catch(() => ({}))) as { message?: string }
  if (!res.ok) throw new Error(payload.message ?? "Gagal membatalkan pesanan.")
}

/** Refund a captured payment via POST /admin/payments/:payment_id/refund. */
export async function refundOrderPaymentApi(
  paymentId: string,
  input: { amount: number; note?: string }
): Promise<void> {
  const res = await rbacFetch(`/admin/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: Math.round(input.amount),
      note: input.note?.trim() || undefined,
    }),
  })
  const payload = (await res.json().catch(() => ({}))) as { message?: string }
  if (!res.ok) throw new Error(payload.message ?? "Gagal memproses pengembalian dana.")
}

/** Create courier shipment & request pickup via POST /admin/shipping/:order_id/create-shipment. */
export async function createOrderShipmentApi(
  orderId: string
): Promise<{ waybill_id?: string | null; message?: string }> {
  const res = await rbacFetch(`/admin/shipping/${encodeURIComponent(orderId)}/create-shipment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  })
  const payload = (await res.json().catch(() => ({}))) as {
    waybill_id?: string | null
    shipment?: { waybill_id?: string | null }
    message?: string
  }
  if (!res.ok) throw new Error(payload.message ?? "Gagal membuat resi dan meminta pickup.")
  return {
    waybill_id: payload.waybill_id ?? payload.shipment?.waybill_id ?? null,
    message: payload.message,
  }
}

/** Map core order status into Indonesian label and semantic badge tone. */
export function getCoreOrderStatusMeta(
  status: string | null | undefined
): { label: string; tone: AdminStatusTone } {
  switch ((status ?? "").toLowerCase()) {
    case "completed":
      return { label: "Selesai", tone: "success" }
    case "pending":
      return { label: "Aktif", tone: "info" }
    case "requires_action":
      return { label: "Perlu Tindakan", tone: "warning" }
    case "canceled":
    case "cancelled":
      return { label: "Dibatalkan", tone: "danger" }
    case "archived":
      return { label: "Diarsipkan", tone: "neutral" }
    default:
      return { label: status || "Aktif", tone: "neutral" }
  }
}

/** Resolve the primary captured payment eligible for refund. */
export function getPrimaryRefundablePayment(
  order: OrderDetailRecord | null
): RefundablePaymentTarget | null {
  if (!order) return null
  for (const collection of order.paymentCollections) {
    for (const payment of collection.payments ?? []) {
      if (!payment.id || payment.canceled_at) continue
      const capturedAmount = toNumber(payment.amount)
      const refundedAmount = (payment.refunds ?? []).reduce((s, r) => s + toNumber(r.amount), 0)
      const maxRefundable = Math.max(0, capturedAmount - refundedAmount)
      if (maxRefundable > 0 && (payment.captured_at || collection.status === "captured")) {
        return { paymentId: payment.id, capturedAmount, refundedAmount, maxRefundable }
      }
    }
  }
  return null
}

/** Format customer full name safely across customer object, address, and Interdispo fallback. */
export function resolveOrderCustomerName(order: OrderDetailRecord): string {
  const fromCustomer = [order.customer?.first_name, order.customer?.last_name]
    .filter(Boolean).join(" ").trim()
  if (fromCustomer) return fromCustomer
  if (order.interdispo?.customer_name) return order.interdispo.customer_name
  const fromAddress = [order.shippingAddress?.first_name, order.shippingAddress?.last_name]
    .filter(Boolean).join(" ").trim()
  return fromAddress || order.email || "Pelanggan Tamu"
}

/** Format structured address fields into clean display lines. */
export function formatAddressDisplay(addr: OrderAddress | null | undefined): {
  recipient: string
  phone: string | null
  lines: string[]
} | null {
  if (!addr) return null
  const recipient = [addr.first_name, addr.last_name].filter(Boolean).join(" ").trim()
  const regionLine = [addr.city, addr.province, addr.postal_code].filter(Boolean).join(", ")
  const lines = [addr.company, addr.address_1, addr.address_2, regionLine].filter(
    (part): part is string => Boolean(part && part.trim())
  )
  if (!recipient && lines.length === 0) return null
  return { recipient: recipient || "Penerima", phone: addr.phone?.trim() || null, lines }
}
