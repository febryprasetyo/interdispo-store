export type PeriodMode = "monthly" | "weekly"
export type TopSalesPeriodMode = "both" | "weekly" | "monthly"
export type TopSalesSortMode = "gmv" | "units"
export type OrderStatusVariant =
  | "processing"
  | "awaiting_payment"
  | "shipping"
  | "delivered"
  | "canceled"

export interface OverviewKpiItem {
  title: string
  value: string
  delta: string
  subtitle: string
}

export interface ChartPoint {
  label: string
  currentHeight: number
  previousHeight: number
  amountLabel: string
  previousLabel: string
  growthLabel: string
}

export interface TopProductRow {
  sku: string
  name: string
  category: string
  pack: string
  akd: string
  wkUnits: number
  moUnits: number
  unitName: string
  wkGmv: string
  moGmv: string
  moGmvNumeric: number
  share: number
  pct: number
}

export interface CategorySalesItem {
  name: string
  valueLabel: string
  percentage: number
  barColor: string
}

export interface OperationalQueueItem {
  key: string
  title: string
  subtitle: string
  badgeText: string
  accent: "primary" | "teal" | "muted" | "warning"
  highlighted?: boolean
  isLive?: boolean
}

export interface RecentOrderRow {
  id: string
  href?: string
  time: string
  customer: string
  phone: string
  product: string
  akdRef: string
  paymentMethod: string
  courier: string
  awb: string
  courierType: "Instant" | "Reguler"
  total: string
  statusLabel:
    | "Siap Dikemas"
    | "Menunggu Bayar"
    | "Dalam Pengiriman"
    | "Selesai"
    | "Dibatalkan"
  statusVariant: OrderStatusVariant
}

export interface AdminOrderItem {
  id: string
  title?: string
  quantity?: number
  variant_sku?: string | null
}

export interface AdminShippingMethod {
  id?: string
  name?: string
}

export interface AdminOrder {
  id: string
  display_id?: number
  status?: string
  payment_status?: string
  fulfillment_status?: string
  total?: number
  currency_code?: string
  created_at?: string
  email?: string
  shipping_address?: {
    first_name?: string
    last_name?: string
    phone?: string
    city?: string
  } | null
  items?: AdminOrderItem[]
  shipping_methods?: AdminShippingMethod[]
}

export interface InventoryLevel {
  stocked_quantity?: number
  reserved_quantity?: number
  available_quantity?: number
}

export interface AdminInventoryItem {
  id: string
  sku?: string | null
  title?: string | null
  stocked_quantity?: number
  location_levels?: InventoryLevel[]
}

export interface AdminUser {
  first_name?: string | null
  last_name?: string | null
  email?: string
}
