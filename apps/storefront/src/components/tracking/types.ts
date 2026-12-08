import type {
  BiteshipShipmentRecord,
  BiteshipTrackingEvent,
  GuestOrderItemSummary,
  ProviderMode,
} from "@interdispo/shared-types"

export interface LiveTrackedOrder {
  orderId: string
  displayId: string
  status: string
  paymentStatus: string
  shippingStatus: string
  paymentMode: ProviderMode
  shippingMode: ProviderMode
  createdAt: string
  customerName: string
  shippingSummary: string
  subtotal: number
  discountAmount: number
  pointsDiscountAmount?: number
  shippingFee: number
  insuranceFee: number
  grossAmount: number
  courierCode?: string | null
  courierName: string
  serviceName: string
  waybillId: string | null
  deliveredAt: string | null
  returnEligible: boolean
  returnClaimWindowHours: number
  items: GuestOrderItemSummary[]
  shipment: BiteshipShipmentRecord | null
  tracking_history: BiteshipTrackingEvent[]
}

export function getPaymentStatusMeta(paymentStatus: string): {
  label: string
  tone: "warning" | "info" | "success" | "danger"
  isUnpaid: boolean
} {
  switch (paymentStatus) {
    case "paid":
    case "settlement":
    case "capture":
      return { label: "Lunas", tone: "success", isUnpaid: false }
    case "expire":
    case "expired":
      return { label: "Kedaluwarsa", tone: "danger", isUnpaid: false }
    case "cancel":
    case "cancelled":
    case "deny":
    case "refunded":
      return { label: "Dibatalkan", tone: "danger", isUnpaid: false }
    default:
      return { label: "Menunggu Pembayaran", tone: "warning", isUnpaid: true }
  }
}

export function getOrderOverallStatusMeta(order: LiveTrackedOrder): {
  label: string
  tone: "warning" | "info" | "success" | "danger"
} {
  const pay = getPaymentStatusMeta(order.paymentStatus)
  if (pay.isUnpaid) {
    return { label: "Menunggu Pembayaran", tone: "warning" }
  }
  if (pay.tone === "danger") {
    return { label: `Pesanan ${pay.label}`, tone: "danger" }
  }
  switch (order.shippingStatus) {
    case "delivered":
      return { label: "Pesanan Terkirim", tone: "success" }
    case "dropping_off":
      return { label: "Sedang Diantar Kurir", tone: "info" }
    case "picked":
    case "picking_up":
    case "allocated":
      return { label: "Dalam Pengiriman", tone: "info" }
    case "confirmed":
      return { label: "Menunggu Pickup Kurir", tone: "info" }
    case "returned":
    case "cancelled":
      return { label: "Pengiriman Dibatalkan / Retur", tone: "danger" }
    default:
      return { label: "Pembayaran Lunas — Diproses Gudang", tone: "success" }
  }
}

export function formatTrackingDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })} WIB`
}
