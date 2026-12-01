import { defineRouteConfig } from "@medusajs/admin-sdk"
import type { ComponentType } from "react"
import { useMemo, useState } from "react"
import { CategorySalesPanel } from "../../components/overview/category-sales-panel"
import {
  CATEGORIES_DATA,
  CHART_SERIES,
  KPI_DATA,
  TOP_PRODUCTS,
} from "../../components/overview/mock-data"
import { OperationalQueuePanel } from "../../components/overview/operational-queue-panel"
import { RecentOrdersTable } from "../../components/overview/recent-orders-table"
import { RevenueChartCard } from "../../components/overview/revenue-chart-card"
import { TopProductsPanel } from "../../components/overview/top-products-panel"
import type {
  PeriodMode,
  TopSalesPeriodMode,
  TopSalesSortMode,
} from "../../components/overview/types"
import { useOverviewData } from "../../components/overview/use-overview-data"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
  BuildingStorefront,
  DownloadIcon,
} from "../../components/ui"
import { useAdminAccess } from "../../lib/admin-access"
import "../../styles/interdispo-admin.css"

export const config = defineRouteConfig({
  label: "Dashboard",
  icon: BuildingStorefront as ComponentType,
  rank: 1,
})

function OverviewContent() {
  const { can } = useAdminAccess()
  const canExportCsv = can("action.export_csv")
  const {
    currentTime,
    operatorName,
    operationalQueues,
    sourceOrders,
    isPreviewOrders,
  } = useOverviewData()

  const [globalPeriod, setGlobalPeriod] = useState<PeriodMode>("monthly")
  const [globalCategory, setGlobalCategory] = useState("all")

  const [trendMode, setTrendMode] = useState<PeriodMode>("weekly")
  const [trendRange, setTrendRange] = useState("nov-w4")
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null)

  const [topSalesPeriod, setTopSalesPeriod] =
    useState<TopSalesPeriodMode>("both")
  const [topSalesSort, setTopSalesSort] = useState<TopSalesSortMode>("gmv")
  const [categoryPeriod, setCategoryPeriod] = useState<PeriodMode>("monthly")

  const activeKpiItems: AdminKpiItem[] = useMemo(
    () =>
      KPI_DATA[globalPeriod].map((kpi) => ({
        label: kpi.title,
        value: kpi.value,
        delta: kpi.delta,
        deltaTone: "positive",
        sub: kpi.subtitle,
      })),
    [globalPeriod]
  )

  const filteredTopProducts = useMemo(() => {
    let rows = [...TOP_PRODUCTS]
    if (globalCategory !== "all") {
      rows = rows.filter((row) => row.category === globalCategory)
    }
    if (topSalesSort === "units") {
      rows.sort((a, b) =>
        topSalesPeriod === "weekly"
          ? b.wkUnits - a.wkUnits
          : b.moUnits - a.moUnits
      )
    } else {
      rows.sort((a, b) => b.moGmvNumeric - a.moGmvNumeric)
    }
    return rows
  }, [globalCategory, topSalesSort, topSalesPeriod])

  function handleGlobalPeriodChange(next: PeriodMode) {
    setGlobalPeriod(next)
    setCategoryPeriod(next)
    setTrendMode(next)
  }

  function handleDownloadCsv() {
    if (!canExportCsv) return
    const headers = [
      "SKU",
      "Produk Medis",
      "Kategori",
      "Izin Edar",
      "Unit Mingguan",
      "Unit Bulanan",
      "GMV Mingguan",
      "GMV Bulanan",
    ]
    const csvRows = [
      headers.join(","),
      ...filteredTopProducts.map((item) =>
        [
          item.sku,
          `"${item.name}"`,
          `"${item.category}"`,
          `"${item.akd}"`,
          item.wkUnits,
          item.moUnits,
          `"${item.wkGmv}"`,
          `"${item.moGmv}"`,
        ].join(",")
      ),
    ]
    const blob = new Blob([csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `interdispo-b2c-report-${globalPeriod}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="w-full flex flex-col gap-y-5">
      {/* Operational Shift Header + Executive Filter Toolbar */}
      <section className="flex flex-col gap-y-3">
        <AdminPageHeader
          badge="Sistem Operasional Aktif • Surabaya Central Hub"
          badgeIcon={
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          }
          title="Portal Operasional Interdispo"
          subtitle="Kendali terpusat pemenuhan pesanan perlengkapan medis, performa penjualan ritel B2C, inventaris gudang, dan kepatuhan izin edar Kemenkes RI."
          actions={
            <div className="lg:text-right shrink-0 space-y-1 bg-white/10 lg:bg-transparent rounded-lg p-3 lg:p-0 border border-white/15 lg:border-0">
              <div className="text-xs text-white font-semibold">
                {operatorName}
              </div>
              <div className="text-xs text-slate-200 font-mono">
                {currentTime || "Memuat waktu WIB..."}
              </div>
              <div className="text-xs text-teal-200 font-medium">
                Shift 1 • Gudang Rungkut Surabaya
              </div>
            </div>
          }
        />

        <div
          className="rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm"
          style={{
            backgroundColor: "var(--id-surface)",
            borderColor: "var(--id-border)",
          }}
        >
          <div>
            <h2
              className="text-sm sm:text-[15px] font-bold"
              style={{ color: "var(--id-heading)" }}
            >
              Ringkasan Performa Penjualan &amp; Operasional Ritel B2C
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: "var(--id-text-muted)" }}
            >
              Data transaksi terverifikasi Interdispo Store (6 Kategori Alat
              Kesehatan • 47 SKU Aktif)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex p-0.5 rounded-lg border text-xs"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderColor: "var(--id-border)",
              }}
            >
              {(["monthly", "weekly"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleGlobalPeriodChange(mode)}
                  className="px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer"
                  style={
                    globalPeriod === mode
                      ? {
                          backgroundColor: "var(--id-primary)",
                          color: "#ffffff",
                        }
                      : { color: "var(--id-text-muted)" }
                  }
                >
                  {mode === "monthly" ? "Bulanan" : "Mingguan"}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter Kategori Produk"
              value={globalCategory}
              onChange={(e) => setGlobalCategory(e.target.value)}
              className="h-8 px-2.5 rounded-lg border text-xs font-medium focus:outline-none cursor-pointer"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderColor: "var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              <option value="all">Semua Kategori (6)</option>
              <option value="Wound Care">Wound Care &amp; Bedah</option>
              <option value="Infusi & Injeksi">Infusi &amp; Injeksi</option>
              <option value="APD & Proteksi">APD &amp; Proteksi</option>
              <option value="Lab & Rapid Test">Lab &amp; Rapid Test</option>
              <option value="Respirasi">Respirasi &amp; Oksigen</option>
              <option value="Kateter & Care">Kateter &amp; Perawatan</option>
            </select>

            <button
              type="button"
              disabled={!canExportCsv}
              title={
                !canExportCsv ? "Memerlukan izin action.export_csv" : undefined
              }
              onClick={handleDownloadCsv}
              className="h-8 px-3.5 rounded-lg text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={{ backgroundColor: "var(--id-primary)" }}
            >
              <DownloadIcon className="w-3.5 h-3.5" />
              Unduh Laporan CSV
            </button>
          </div>
        </div>
      </section>

      {/* Executive KPI Cards */}
      <AdminKpiStrip items={activeKpiItems} />

      {/* Sales Trend Chart + Operational Fulfillment Queue */}
      <section className="grid grid-cols-12 gap-4">
        <RevenueChartCard
          trendMode={trendMode}
          onTrendModeChange={setTrendMode}
          trendRange={trendRange}
          onTrendRangeChange={setTrendRange}
          hoveredBarIdx={hoveredBarIdx}
          onHoverBar={setHoveredBarIdx}
          points={CHART_SERIES[trendMode]}
        />
        <OperationalQueuePanel queues={operationalQueues} />
      </section>

      {/* Top Selling Products + Category Breakdown */}
      <section className="grid grid-cols-12 gap-4">
        <TopProductsPanel
          products={filteredTopProducts}
          period={topSalesPeriod}
          onPeriodChange={setTopSalesPeriod}
          sort={topSalesSort}
          onSortChange={setTopSalesSort}
        />
        <CategorySalesPanel
          categories={CATEGORIES_DATA[categoryPeriod]}
          period={categoryPeriod}
          onPeriodChange={setCategoryPeriod}
        />
      </section>

      {/* Recent Orders Table */}
      <RecentOrdersTable orders={sourceOrders} isPreview={isPreviewOrders} />
    </div>
  )
}

export default function OverviewPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.dashboard">
      <OverviewContent />
    </RoutePermissionGuard>
  )
}
