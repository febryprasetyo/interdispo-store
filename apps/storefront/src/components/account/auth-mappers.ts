import type {
  CustomerAddressRecord,
  CustomerProfilePayload,
  OrderPointsEarned,
} from "@interdispo/shared-types"

export interface UserAddress {
  id: string
  label: string
  recipientName: string
  phone: string
  addressLine: string
  areaId?: string | null
  district: string
  city: string
  province: string
  postalCode: string
  pinpointNote?: string | null
  latitude?: number | null
  longitude?: number | null
  isDefault: boolean
}

export interface UserProfile {
  id: string
  name: string
  firstName: string
  lastName: string
  email: string
  phone: string
  companyName?: string | null
  totalSpend: number
  totalOrders: number
  avatarUrl?: string
}

export interface CustomerOrderItemSummary {
  title: string
  sku: string
  quantity: number
  price: number
  variant?: string
}

export interface CustomerOrderSummary {
  orderId?: string
  displayId: string
  createdAt: string
  statusLabel: string
  paymentStatus: "unpaid" | "paid" | "processing" | "cancelled"
  rawPaymentStatus?: string
  shippingStatus?: string
  subtotal: number
  discountAmount: number
  pointsDiscountAmount: number
  shippingFee: number
  insuranceFee: number
  grossAmount: number
  itemCount: number
  items: CustomerOrderItemSummary[]
  courierName: string
  serviceName: string
  waybillId?: string | null
  shippingAddress: string
  returnEligible?: boolean
  returnClaimWindowHours?: number
  /** Poin Dispo from this order (net of returns); null when it earns none. */
  pointsEarned?: OrderPointsEarned | null
}

export function mapAddressRecord(rec: CustomerAddressRecord): UserAddress {
  return {
    id: rec.id,
    label: rec.label || "Alamat",
    recipientName: rec.recipient_name || "",
    phone: rec.phone || "",
    addressLine: rec.street_address || "",
    areaId: rec.area_id ?? null,
    district: rec.district || "",
    city: rec.city || "",
    province: rec.province || "",
    postalCode: rec.postal_code || "",
    pinpointNote: rec.pinpoint_note ?? null,
    latitude: typeof rec.latitude === "number" ? rec.latitude : null,
    longitude: typeof rec.longitude === "number" ? rec.longitude : null,
    isDefault: Boolean(rec.is_default),
  }
}

export function mapProfilePayload(
  raw: CustomerProfilePayload,
  orders: CustomerOrderSummary[] = []
): UserProfile {
  const firstName = raw.first_name?.trim() || ""
  const lastName = raw.last_name?.trim() || ""
  const fullName =
    [firstName, lastName].filter(Boolean).join(" ") || raw.email.split("@")[0]
  const totalSpend = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.grossAmount, 0)

  return {
    id: raw.id,
    name: fullName,
    firstName,
    lastName,
    email: raw.email,
    phone: raw.phone || "",
    companyName: raw.company_name ?? null,
    totalSpend,
    totalOrders: orders.length,
  }
}

function normalizePaymentStatus(
  rawStatus?: string
): "unpaid" | "paid" | "processing" | "cancelled" {
  switch ((rawStatus || "").toLowerCase()) {
    case "paid":
    case "settlement":
    case "capture":
      return "paid"
    case "expire":
    case "expired":
    case "cancel":
    case "cancelled":
    case "deny":
    case "refunded":
      return "cancelled"
    case "pending":
    case "processing":
      return "processing"
    default:
      return "unpaid"
  }
}

function deriveStatusLabel(rawOrder: Record<string, unknown>): string {
  const pay = normalizePaymentStatus(String(rawOrder.paymentStatus || ""))
  if (pay === "unpaid") return "Menunggu Pembayaran"
  if (pay === "processing") return "Menunggu Konfirmasi Pembayaran"
  if (pay === "cancelled") return "Dibatalkan / Kedaluwarsa"

  const ship = String(rawOrder.shippingStatus || "").toLowerCase()
  switch (ship) {
    case "delivered":
      return "Pesanan Terkirim"
    case "dropping_off":
      return "Sedang Diantar Kurir"
    case "picked":
    case "picking_up":
    case "allocated":
      return "Dalam Pengiriman"
    case "confirmed":
      return "Menunggu Pickup Kurir"
    case "returned":
    case "cancelled":
      return "Pengiriman Dibatalkan / Retur"
    default:
      return "Diproses Gudang"
  }
}

function formatOrderDate(iso: string): string {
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

export function mapAccountOrder(raw: Record<string, unknown>): CustomerOrderSummary {
  const itemsRaw = Array.isArray(raw.items) ? raw.items : []
  const items: CustomerOrderItemSummary[] = itemsRaw.map(
    (item: Record<string, unknown>) => ({
      title: String(item.title || "Produk Medis"),
      sku: String(item.sku || "-"),
      quantity: Number(item.quantity || 1),
      price: Number(item.unit_price ?? item.price ?? 0),
      variant: item.variant ? String(item.variant) : undefined,
    })
  )

  return {
    orderId: raw.orderId ? String(raw.orderId) : undefined,
    displayId: String(raw.displayId || ""),
    createdAt: formatOrderDate(String(raw.createdAt || "")),
    statusLabel: deriveStatusLabel(raw),
    paymentStatus: normalizePaymentStatus(String(raw.paymentStatus || "")),
    rawPaymentStatus: raw.paymentStatus ? String(raw.paymentStatus) : undefined,
    shippingStatus: raw.shippingStatus ? String(raw.shippingStatus) : undefined,
    subtotal: Number(raw.subtotal || 0),
    discountAmount: Number(raw.discountAmount || 0),
    pointsDiscountAmount: Number(raw.pointsDiscountAmount || 0),
    shippingFee: Number(raw.shippingFee || 0),
    insuranceFee: Number(raw.insuranceFee || 0),
    grossAmount: Number(raw.grossAmount || 0),
    itemCount: Number(raw.itemCount || items.reduce((s, i) => s + i.quantity, 0)),
    items,
    courierName: String(raw.courierName || "-"),
    serviceName: String(raw.serviceName || "-"),
    waybillId: raw.waybillId ? String(raw.waybillId) : null,
    shippingAddress: String(raw.shippingSummary || raw.shippingAddress || "-"),
    returnEligible: Boolean(raw.returnEligible),
    returnClaimWindowHours:
      typeof raw.returnClaimWindowHours === "number"
        ? raw.returnClaimWindowHours
        : undefined,
    pointsEarned: mapOrderPoints(raw.pointsEarned),
  }
}

function mapOrderPoints(raw: unknown): OrderPointsEarned | null {
  if (!raw || typeof raw !== "object") return null
  const value = raw as Record<string, unknown>
  const points = Number(value.points)
  const status = value.status
  if (!Number.isFinite(points) || (status !== "pending" && status !== "active" && status !== "void")) {
    return null
  }
  return { points, status }
}

export function splitName(fullName: string): {
  first_name: string
  last_name: string
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { first_name: "Pelanggan", last_name: "" }
  if (parts.length === 1) return { first_name: parts[0], last_name: "" }
  return { first_name: parts[0], last_name: parts.slice(1).join(" ") }
}
