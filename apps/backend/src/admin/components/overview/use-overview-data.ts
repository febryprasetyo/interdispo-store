import { useCallback, useEffect, useMemo, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import type { AdminKpiItem } from "../ui"
import type {
  AdminOverviewPayload,
  AdminOverviewRecentOrder,
  AdminUser,
  CategorySalesItem,
  ChartPoint,
  OperationalQueueItem,
  OrderStatusVariant,
  PeriodMode,
  RecentOrderRow,
  TopProductRow,
} from "./types"

const CATEGORY_BAR_COLORS = [
  "var(--id-primary)",
  "var(--id-teal)",
  "#0284c7",
  "#059669",
  "#d97706",
  "#64748b",
]

function mapRecentOrder(order: AdminOverviewRecentOrder): RecentOrderRow {
  const payLower = (order.paymentStatus || "").toLowerCase()
  const shipLower = (order.shippingStatus || "").toLowerCase()
  const isInstant = /instant|gojek|grab|sameday/i.test(order.courierName || "")

  let statusLabel: RecentOrderRow["statusLabel"] = "Siap Dikemas"
  let statusVariant: OrderStatusVariant = "processing"
  let paymentStatusLabel = "Lunas"

  if (payLower === "canceled" || payLower === "expired" || shipLower === "canceled") {
    statusLabel = "Dibatalkan"
    statusVariant = "canceled"
    paymentStatusLabel = "Dibatalkan"
  } else if (
    payLower === "not_paid" ||
    payLower === "awaiting" ||
    payLower === "pending" ||
    payLower === "requires_action"
  ) {
    statusLabel = "Menunggu Bayar"
    statusVariant = "awaiting_payment"
    paymentStatusLabel = "Menunggu"
  } else if (shipLower === "delivered") {
    statusLabel = "Selesai"
    statusVariant = "delivered"
  } else if (
    shipLower === "in_transit" ||
    shipLower === "shipped" ||
    shipLower === "picked_up" ||
    shipLower === "out_for_delivery"
  ) {
    statusLabel = "Dalam Pengiriman"
    statusVariant = "shipping"
  }

  const extra = order.itemCount > 1 ? ` + ${order.itemCount - 1} item` : ""

  return {
    id: order.displayId || order.orderId.slice(-10).toUpperCase(),
    href: `/app/interdispo-orders/${order.orderId}`,
    time: formatDateTimeId(order.createdAt),
    customer: order.customerName || "Pelanggan Interdispo",
    phone: order.customerPhone || "—",
    product: `${order.primaryItemTitle || "Produk Medis"}${extra}`,
    paymentMethod: order.paymentMethod || "—",
    paymentStatusLabel,
    courier: order.courierName || "Kurir Pengiriman",
    awb:
      order.waybillId ||
      (statusVariant === "awaiting_payment"
        ? "Menunggu Lunas"
        : "Menunggu Resi"),
    courierType: isInstant ? "Instant" : "Reguler",
    total: formatRupiah(order.grossAmount),
    statusLabel,
    statusVariant,
  }
}

/**
 * Manage live WIB clock, operator info, and live `GET /admin/overview` aggregation.
 */
export function useOverviewData(period: PeriodMode) {
  const [currentTime, setCurrentTime] = useState("")
  const [operatorName, setOperatorName] = useState("Tim Operasional")
  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      setCurrentTime(
        now.toLocaleDateString("id-ID", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Jakarta",
        }) + " WIB"
      )
    }
    updateTime()
    const timer = setInterval(updateTime, 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true
    async function loadUser() {
      try {
        const res = await rbacFetch("/admin/users/me")
        if (!res.ok) return
        const data = (await res.json()) as { user?: AdminUser }
        const user = data.user
        if (user && active) {
          const fullName = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim()
          if (fullName || user.email) {
            setOperatorName(fullName || user.email || "Tim Operasional")
          }
        }
      } catch {
        // Keep default operator name
      }
    }
    void loadUser()
    return () => {
      active = false
    }
  }, [])

  const fetchOverview = useCallback(async (activePeriod: PeriodMode) => {
    setLoading(true)
    setError(null)
    const range = activePeriod === "weekly" ? "7d" : "30d"
    try {
      const res = await rbacFetch(`/admin/overview?range=${range}`)
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          message?: string
        }
        setError(
          errData.message ||
            `Gagal memuat ringkasan operasional (HTTP ${res.status}).`
        )
        return
      }
      const data = (await res.json()) as AdminOverviewPayload
      setOverview(data)
    } catch {
      setError("Gagal memuat data dashboard. Periksa koneksi, lalu coba lagi.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchOverview(period)
  }, [fetchOverview, period])

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const kpis = overview?.kpis
    if (!kpis) {
      return [
        { label: "Total Pendapatan", value: "—", sub: "Memuat data..." },
        { label: "Total Pesanan", value: "—", sub: "Memuat data..." },
        { label: "Rata-rata Nilai Pesanan", value: "—", sub: "Memuat data..." },
        { label: "Retur & Stok Menipis", value: "—", sub: "Memuat data..." },
      ]
    }
    return [
      {
        label: period === "weekly" ? "Pendapatan (7 Hari)" : "Pendapatan (30 Hari)",
        value: formatRupiah(kpis.totalRevenue),
        sub: `${kpis.paidOrdersCount} pesanan lunas dari ${kpis.totalOrders} pesanan`,
      },
      {
        label: "Pesanan Baru & Siap Kirim",
        value: `${kpis.newOrdersCount + kpis.readyToShipCount}`,
        sub: `${kpis.newOrdersCount} pesanan baru • ${kpis.readyToShipCount} siap dikirim`,
      },
      {
        label: "Rata-rata Nilai Pesanan",
        value: formatRupiah(kpis.averageOrderValue),
        sub: `Periode ${overview.periodDays} hari terakhir`,
      },
      {
        label: "Klaim Retur & Stok Menipis",
        value: `${kpis.pendingReturnsCount} / ${kpis.lowStockCount}`,
        sub: `${kpis.pendingReturnsCount} retur tertunda • ${kpis.lowStockCount} SKU ≤ ${overview.lowStockThreshold} unit`,
      },
    ]
  }, [overview, period])

  const chartPoints: ChartPoint[] = useMemo(() => {
    const trend = overview?.dailyTrend ?? []
    if (trend.length === 0) return []
    const maxRev = Math.max(...trend.map((pt) => pt.revenue), 1)
    return trend.map((pt) => ({
      date: pt.date,
      label: pt.label,
      heightPx: pt.revenue > 0 ? Math.max(12, Math.round((pt.revenue / maxRev) * 136)) : 4,
      revenue: pt.revenue,
      revenueLabel: formatRupiah(pt.revenue),
      ordersCount: pt.ordersCount,
    }))
  }, [overview])

  const topProducts: TopProductRow[] = useMemo(() => {
    const items = overview?.topProducts ?? []
    if (items.length === 0) return []
    const totalRev = items.reduce((sum, item) => sum + item.revenue, 0) || 1
    const maxRev = Math.max(...items.map((item) => item.revenue), 1)
    return items.map((item) => ({
      productId: item.productId,
      sku: item.sku,
      title: item.title,
      categoryName: item.categoryName,
      nieAkdAkl: item.nieAkdAkl,
      unitsSold: item.unitsSold,
      revenue: item.revenue,
      revenueLabel: formatRupiah(item.revenue),
      share: Math.round((item.revenue / totalRev) * 100),
      pct: Math.round((item.revenue / maxRev) * 100),
    }))
  }, [overview])

  const categories: CategorySalesItem[] = useMemo(() => {
    const cats = overview?.categorySales ?? []
    return cats.map((cat, idx) => ({
      name: cat.categoryName,
      revenue: cat.revenue,
      revenueLabel: formatRupiah(cat.revenue),
      ordersCount: cat.ordersCount,
      percentage: cat.percentage,
      barColor: CATEGORY_BAR_COLORS[idx % CATEGORY_BAR_COLORS.length],
    }))
  }, [overview])

  const operationalQueues: OperationalQueueItem[] = useMemo(() => {
    const kpis = overview?.kpis
    const threshold = overview?.lowStockThreshold ?? 10
    return [
      {
        key: "new_orders",
        title: "Pesanan Baru Masuk",
        subtitle: "Perlu verifikasi pembayaran & konfirmasi",
        badgeText: kpis ? `${kpis.newOrdersCount} Pesanan` : "...",
        accent: "primary",
        highlighted: Boolean(kpis && kpis.newOrdersCount > 0),
        isLive: true,
      },
      {
        key: "ready_to_ship",
        title: "Siap Dikemas / Dikirim",
        subtitle: "Menunggu pembuatan resi & pickup kurir",
        badgeText: kpis ? `${kpis.readyToShipCount} Pesanan` : "...",
        accent: "teal",
        isLive: true,
      },
      {
        key: "pending_returns",
        title: "Klaim Retur Tertunda",
        subtitle: "Menunggu pengecekan video unboxing",
        badgeText: kpis ? `${kpis.pendingReturnsCount} Klaim` : "...",
        accent: kpis && kpis.pendingReturnsCount > 0 ? "warning" : "muted",
        isLive: true,
      },
      {
        key: "low_stock",
        title: "Stok Perlu Diisi Ulang",
        subtitle: `Tersisa ≤ ${threshold} unit di Gudang Pusat`,
        badgeText: kpis ? `${kpis.lowStockCount} SKU` : "...",
        accent: kpis && kpis.lowStockCount > 0 ? "warning" : "teal",
        highlighted: Boolean(kpis && kpis.lowStockCount > 0),
        isLive: true,
      },
    ]
  }, [overview])

  const recentOrders: RecentOrderRow[] = useMemo(
    () => (overview?.recentOrders ?? []).map(mapRecentOrder),
    [overview]
  )

  const availableCategories = useMemo(() => {
    const set = new Set<string>()
    for (const c of overview?.categorySales ?? []) {
      if (c.categoryName) set.add(c.categoryName)
    }
    for (const p of overview?.topProducts ?? []) {
      if (p.categoryName) set.add(p.categoryName)
    }
    return Array.from(set)
  }, [overview])

  return {
    currentTime,
    operatorName,
    overview,
    loading,
    error,
    setError,
    refresh: () => void fetchOverview(period),
    kpiItems,
    chartPoints,
    topProducts,
    categories,
    operationalQueues,
    lowStockItems: overview?.lowStockItems ?? [],
    lowStockThreshold: overview?.lowStockThreshold ?? 10,
    recentOrders,
    availableCategories,
  }
}
