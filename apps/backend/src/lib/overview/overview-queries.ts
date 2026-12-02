import type {
  AdminOverviewCategorySale,
  AdminOverviewLowStockItem,
  AdminOverviewRecentOrder,
  AdminOverviewTopProduct,
  AdminOverviewTrendPoint,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export function parseOverviewRangeDays(rangeParam?: string | null): number {
  switch ((rangeParam ?? "").trim().toLowerCase()) {
    case "7d":
      return 7
    case "90d":
      return 90
    case "30d":
    default:
      return 30
  }
}

export function formatShortIdDateLabel(isoDate: string): string {
  const [yyyy, mm, dd] = isoDate.split("-")
  if (!yyyy || !mm || !dd) return isoDate
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ]
  const monthLabel = months[Math.max(0, Number(mm) - 1)] ?? mm
  return `${Number(dd)} ${monthLabel}`
}

/**
 * Generates a contiguous series of daily buckets (WIB UTC+7) for `periodDays`,
 * filling missing days with zero revenue & zero orders.
 */
export function buildDailyTrendSeries(
  periodDays: number,
  rows: Array<{ day_key: string; revenue: string | number; orders_count: string | number }>,
  nowMs = Date.now()
): AdminOverviewTrendPoint[] {
  const byDay = new Map<string, { revenue: number; ordersCount: number }>()
  for (const r of rows) {
    byDay.set(r.day_key, {
      revenue: Math.round(Number(r.revenue ?? 0)),
      ordersCount: Math.round(Number(r.orders_count ?? 0)),
    })
  }

  const wibOffsetMs = 7 * 60 * 60 * 1000
  const result: AdminOverviewTrendPoint[] = []
  for (let i = periodDays - 1; i >= 0; i -= 1) {
    const d = new Date(nowMs + wibOffsetMs - i * 24 * 60 * 60 * 1000)
    const dateStr = d.toISOString().slice(0, 10)
    const entry = byDay.get(dateStr) ?? { revenue: 0, ordersCount: 0 }
    result.push({
      date: dateStr,
      label: formatShortIdDateLabel(dateStr),
      revenue: entry.revenue,
      ordersCount: entry.ordersCount,
    })
  }
  return result
}

export function computeCategorySalesPercentages(
  rows: Array<{ category_name: string | null; revenue: string | number; orders_count: string | number }>
): AdminOverviewCategorySale[] {
  const totalRevenue = rows.reduce((sum, r) => sum + Math.max(0, Number(r.revenue ?? 0)), 0)
  return rows.map((r) => {
    const rev = Math.round(Number(r.revenue ?? 0))
    const percentage =
      totalRevenue > 0 ? Math.round((rev / totalRevenue) * 1000) / 10 : 0
    return {
      categoryName: r.category_name?.trim() || "Perlengkapan Medis Lainnya",
      revenue: rev,
      ordersCount: Math.round(Number(r.orders_count ?? 0)),
      percentage,
    }
  })
}

export function mapLowStockRow(row: {
  variant_id: string
  product_id: string
  product_title: string
  variant_title: string | null
  sku: string | null
  stocked_quantity: string | number
  reserved_quantity: string | number
}): AdminOverviewLowStockItem {
  const stocked = Math.max(0, Math.round(Number(row.stocked_quantity ?? 0)))
  const reserved = Math.max(0, Math.round(Number(row.reserved_quantity ?? 0)))
  const available = Math.max(0, stocked - reserved)
  const title =
    row.variant_title && row.variant_title !== "Default Variant"
      ? `${row.product_title} (${row.variant_title})`
      : row.product_title

  return {
    variantId: row.variant_id,
    productId: row.product_id,
    title,
    sku: row.sku ?? "-",
    availableQuantity: available,
    stockedQuantity: stocked,
    reservedQuantity: reserved,
  }
}

export function mapTopProductRow(row: {
  product_id: string
  sku: string | null
  title: string
  category_name: string | null
  nie_akd_akl: string | null
  units_sold: string | number
  revenue: string | number
}): AdminOverviewTopProduct {
  return {
    productId: row.product_id,
    sku: row.sku ?? "-",
    title: row.title,
    categoryName: row.category_name?.trim() || "Produk Medis",
    nieAkdAkl: row.nie_akd_akl || null,
    unitsSold: Math.round(Number(row.units_sold ?? 0)),
    revenue: Math.round(Number(row.revenue ?? 0)),
  }
}

export function mapRecentOrderRow(row: {
  order_id: string
  display_id: string
  created_at: Date | string
  customer_name: string | null
  customer_phone: string | null
  primary_item_title: string | null
  item_count: string | number
  payment_method: string | null
  payment_status: string | null
  courier_name: string | null
  waybill_id: string | null
  shipping_status: string | null
  gross_amount: string | number | null
}): AdminOverviewRecentOrder {
  const createdAt =
    row.created_at instanceof Date
      ? row.created_at.toISOString()
      : new Date(row.created_at).toISOString()

  return {
    orderId: row.order_id,
    displayId: row.display_id,
    createdAt,
    customerName: row.customer_name?.trim() || "Pelanggan Interdispo",
    customerPhone: row.customer_phone?.trim() || "-",
    primaryItemTitle: row.primary_item_title?.trim() || "Produk Medis",
    itemCount: Math.max(1, Math.round(Number(row.item_count ?? 1))),
    paymentMethod: row.payment_method?.trim() || "QRIS / VA",
    paymentStatus: row.payment_status?.trim() || "awaiting_method",
    courierName: row.courier_name?.trim() || "Belum ditentukan",
    waybillId: row.waybill_id || null,
    shippingStatus: row.shipping_status?.trim() || "awaiting_shipment",
    grossAmount: Math.round(Number(row.gross_amount ?? 0)),
  }
}
