import type { AdminOrderPoints } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatRupiah, type StatusTone } from "../../lib/format"
import { getShipmentStatusMeta, type ShipmentStatusMeta } from "../shipping/types"
import type { AdminSegmentedOption } from "../ui"
import type { OrderDetailRecord, OrderTimelineEntry } from "./order-api"

export type InterdispoPaymentFilter =
  | "all"
  | "settlement"
  | "pending"
  | "awaiting_method"
  | "expire"
  | "cancel"

export type OrderPaymentSegment = "all" | "paid" | "pending" | "failed"

export const ORDER_PAYMENT_SEGMENT_OPTIONS: AdminSegmentedOption<OrderPaymentSegment>[] = [
  { value: "all", label: "Semua" },
  { value: "paid", label: "Lunas" },
  { value: "pending", label: "Menunggu Bayar" },
  { value: "failed", label: "Gagal / Batal" },
]

/**
 * Check whether a payment status represents a failed, expired, or cancelled transaction.
 */
export function isFailedPaymentStatus(status: string | null | undefined): boolean {
  const normalized = (status ?? "").trim().toLowerCase()
  return (
    normalized === "expire" ||
    normalized === "expired" ||
    normalized === "cancel" ||
    normalized === "canceled" ||
    normalized === "deny" ||
    normalized === "failure" ||
    normalized === "refund" ||
    normalized === "refunded"
  )
}

/**
 * Check whether a payment status represents a confirmed paid transaction.
 */
export function isPaidOrderStatus(status: string | null | undefined): boolean {
  const normalized = (status ?? "").trim().toLowerCase()
  return normalized === "settlement" || normalized === "capture" || normalized === "paid"
}

/**
 * Shipping dispatch and label printing are only allowed for paid, non-canceled orders.
 */
export function canShipOrPrintOrder(
  paymentStatus: string | null | undefined,
  orderStatus?: string | null
): boolean {
  if ((orderStatus ?? "").trim().toLowerCase() === "canceled") {
    return false
  }
  return isPaidOrderStatus(paymentStatus)
}

export interface InterdispoOrderItem {
  id?: string
  order_id: string
  display_id: string | number
  midtrans_order_id: string | null
  payment_status: string
  payment_channel: string | null
  shipping_status: string | null
  courier_name: string | null
  service_name: string | null
  waybill_id: string | null
  label_printed_at: string | null
  label_print_count: number
  gross_amount: number
  customer_name: string | null
  customer_email: string | null
  created_at: string
  /** Detail endpoint only. */
  points?: AdminOrderPoints
}

export interface InterdispoOrderCounts {
  all: number
  paid: number
  pending: number
  awaiting_shipment: number
  shipped: number
}

export interface InterdispoOrdersListResponse {
  orders: InterdispoOrderItem[]
  counts: InterdispoOrderCounts
}

export const EMPTY_ORDER_COUNTS: InterdispoOrderCounts = {
  all: 0,
  paid: 0,
  pending: 0,
  awaiting_shipment: 0,
  shipped: 0,
}

export const PAYMENT_FILTER_TABS: Array<{
  id: InterdispoPaymentFilter
  label: string
}> = [
  { id: "all", label: "Semua" },
  { id: "settlement", label: "Lunas" },
  { id: "pending", label: "Menunggu Pembayaran" },
  { id: "awaiting_method", label: "Belum Pilih Pembayaran" },
  { id: "expire", label: "Kedaluwarsa" },
  { id: "cancel", label: "Dibatalkan" },
]

export interface PaymentStatusMeta {
  label: string
  tone: StatusTone
}

const CHANNEL_LABELS: Record<string, string> = {
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  bca_va: "BCA Virtual Account",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  permata_va: "Permata Virtual Account",
  cimb_va: "CIMB Niaga VA",
  mandiri_va: "Mandiri Bill",
  echannel: "Mandiri Bill",
  bank_transfer: "Transfer Bank",
  credit_card: "Kartu Kredit",
  cstore: "Gerai Retail",
  alfamart: "Alfamart",
  indomaret: "Indomaret",
}

/**
 * Map raw Midtrans/Interdispo payment status into Indonesian label and semantic tone.
 */
export function getMidtransPaymentMeta(
  status: string | null | undefined
): PaymentStatusMeta {
  switch ((status ?? "").toLowerCase()) {
    case "settlement":
    case "capture":
      return { label: "Lunas", tone: "success" }
    case "pending":
    case "awaiting_method":
      return { label: "Menunggu Pembayaran", tone: "warning" }
    case "expire":
    case "expired":
      return { label: "Kedaluwarsa", tone: "danger" }
    case "cancel":
    case "deny":
    case "failure":
      return { label: "Dibatalkan", tone: "danger" }
    default:
      return { label: status || "Menunggu Pembayaran", tone: "neutral" }
  }
}

/**
 * Format Midtrans payment channel identifier for display.
 */
export function formatPaymentChannel(channel: string | null | undefined): string {
  if (!channel) return "Belum dipilih"
  const normalized = channel.trim().toLowerCase()
  if (CHANNEL_LABELS[normalized]) {
    return CHANNEL_LABELS[normalized]
  }
  return channel.replace(/_/g, " ").toUpperCase()
}

/**
 * Resolve Biteship shipping status with safe fallback when shipment has not been created.
 */
export function getOrderShippingMeta(
  status: string | null | undefined
): ShipmentStatusMeta {
  if (!status) {
    return { label: "Belum Diproses", tone: "neutral" }
  }
  return getShipmentStatusMeta(status)
}

/**
 * Format order display ID consistently with leading "#".
 */
export function formatOrderDisplayId(
  displayId: string | number | null | undefined,
  fallbackId?: string
): string {
  if (displayId !== null && displayId !== undefined && String(displayId).trim() !== "") {
    const raw = String(displayId).trim()
    return raw.startsWith("#") ? raw : `#${raw}`
  }
  return fallbackId ? `#${fallbackId.slice(-6).toUpperCase()}` : "—"
}

/**
 * Builds chronological order activity entries sorted newest-first.
 */
export function buildOrderTimeline(order: OrderDetailRecord): OrderTimelineEntry[] {
  const entries: OrderTimelineEntry[] = []
  if (order.createdAt) {
    entries.push({
      id: "created",
      title: "Pesanan Dibuat",
      detail: `Nomor ${order.displayId} tercatat di sistem.`,
      timestamp: order.createdAt,
    })
  }

  const capturedAt = order.paymentCollections
    .flatMap((c) => c.payments ?? [])
    .map((p) => p.captured_at)
    .find(Boolean)
  const paymentMeta = getMidtransPaymentMeta(order.paymentStatus)
  if (capturedAt || ["settlement", "capture"].includes(order.paymentStatus.toLowerCase())) {
    entries.push({
      id: "payment",
      title: `Pembayaran ${paymentMeta.label}`,
      detail: order.interdispo?.payment_channel
        ? `Kanal: ${formatPaymentChannel(order.interdispo.payment_channel)}`
        : undefined,
      timestamp: capturedAt ?? order.updatedAt,
    })
  }

  if (order.interdispo?.label_printed_at) {
    entries.push({
      id: "label-printed",
      title: "Label Pengiriman Dicetak",
      detail: `Total dicetak ${order.interdispo.label_print_count}x.`,
      timestamp: order.interdispo.label_printed_at,
    })
  }

  order.trackingHistory.forEach((ev, idx) => {
    entries.push({
      id: `track-${idx}-${ev.updated_at}`,
      title: ev.note || "Pembaruan Kurir",
      detail: ev.location || undefined,
      timestamp: ev.updated_at,
    })
  })

  order.paymentCollections
    .flatMap((c) => c.payments ?? [])
    .flatMap((p) => p.refunds ?? [])
    .forEach((ref) => {
      entries.push({
        id: `refund-${ref.id}`,
        title: `Refund ${formatRupiah(Number(ref.amount || 0))}`,
        detail: ref.note || ref.reason || "Pengembalian dana diproses.",
        timestamp: ref.created_at ?? null,
      })
    })

  if (order.deliveredAt) {
    entries.push({
      id: "delivered",
      title: "Pesanan Diterima Pelanggan",
      detail: "Pengiriman selesai.",
      timestamp: order.deliveredAt,
    })
  }
  if (order.canceledAt || order.status.toLowerCase() === "canceled") {
    entries.push({
      id: "canceled",
      title: "Pesanan Dibatalkan",
      detail: "Status pesanan diubah menjadi dibatalkan.",
      timestamp: order.canceledAt ?? order.updatedAt,
    })
  }

  entries.sort((a, b) => {
    const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0
    const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0
    return tb - ta
  })
  if (entries.length > 0) entries[0].active = true
  return entries
}
