import type {
  AdminOverviewCategorySale,
  AdminOverviewKpis,
  AdminOverviewLowStockItem,
  AdminOverviewPayload,
  AdminOverviewRecentOrder,
  AdminOverviewTopProduct,
  AdminOverviewTrendPoint,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export type {
  AdminOverviewCategorySale,
  AdminOverviewKpis,
  AdminOverviewLowStockItem,
  AdminOverviewPayload,
  AdminOverviewRecentOrder,
  AdminOverviewTopProduct,
  AdminOverviewTrendPoint,
}

export type PeriodMode = "monthly" | "weekly"
export type TopSalesSortMode = "gmv" | "units"
export type OrderStatusVariant =
  | "processing"
  | "awaiting_payment"
  | "shipping"
  | "delivered"
  | "canceled"

export interface ChartPoint {
  date: string
  label: string
  heightPx: number
  revenue: number
  revenueLabel: string
  ordersCount: number
}

export interface TopProductRow {
  productId: string
  sku: string
  title: string
  categoryName: string
  nieAkdAkl: string | null
  unitsSold: number
  revenue: number
  revenueLabel: string
  share: number
  pct: number
}

export interface CategorySalesItem {
  name: string
  revenue: number
  revenueLabel: string
  ordersCount: number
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
  href: string
  time: string
  customer: string
  phone: string
  product: string
  paymentMethod: string
  paymentStatusLabel: string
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

export interface AdminUser {
  first_name?: string | null
  last_name?: string | null
  email?: string
}
