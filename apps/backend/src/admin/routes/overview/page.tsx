import { defineRouteConfig } from "@medusajs/admin-sdk"
import type { ComponentType } from "react"
import { useMemo, useState } from "react"
import { CategorySalesPanel } from "../../components/overview/category-sales-panel"
import { OperationalQueuePanel } from "../../components/overview/operational-queue-panel"
import { RecentOrdersTable } from "../../components/overview/recent-orders-table"
import { RevenueChartCard } from "../../components/overview/revenue-chart-card"
import { TopProductsPanel } from "../../components/overview/top-products-panel"
import type { PeriodMode, TopSalesSortMode } from "../../components/overview/types"
import { useOverviewData } from "../../components/overview/use-overview-data"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowPath,
  BuildingStorefront,
  DownloadIcon,
} from "../../components/ui"
import { useAdminAccess } from "../../lib/admin-access"
import { formatRupiah } from "../../lib/format"
import "../../styles/interdispo-admin.css"

export const config = defineRouteConfig({
  label: "Dashboard",
  icon: BuildingStorefront as ComponentType,
  rank: 1,
})

function OverviewContent() {
  const { can } = useAdminAccess()
  const canExportCsv = can("action.export_csv")

  const [globalPeriod, setGlobalPeriod] = useState<PeriodMode>("monthly")
  const [globalCategory, setGlobalCategory] = useState("all")
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null)
  const [topSalesSort, setTopSalesSort] = useState<TopSalesSortMode>("gmv")

  const {
    currentTime,
    operatorName,
    overview,
    loading,
    error,
    setError,
    refresh,
    kpiItems,
    chartPoints,
    topProducts,
    categories,
    operationalQueues,
    lowStockItems,
    lowStockThreshold,
    recentOrders,
    availableCategories,
  } = useOverviewData(globalPeriod)

  const filteredTopProducts = useMemo(() => {
    let rows = [...topProducts]
    if (globalCategory !== "all") {
      rows = rows.filter((row) => row.categoryName === globalCategory)
    }
    if (topSalesSort === "units") {
      rows.sort((a, b) => b.unitsSold - a.unitsSold)
    } else {
      rows.sort((a, b) => b.revenue - a.revenue)
    }
    return rows
  }, [topProducts, globalCategory, topSalesSort])

  function handleDownloadCsv() {
    if (!canExportCsv) return
    const headers = [
      "SKU",
      "Produk Medis",
      "Kategori",
      "Izin Edar",
      "Unit Terjual",
      "Total GMV",
    ]
    const csvRows = [
      headers.join(","),
      ...filteredTopProducts.map((item) =>
        [
          item.sku,
          `"${item.title.replace(/"/g, '""')}"`,
          `"${item.categoryName.replace(/"/g, '""')}"`,
          `"${(item.nieAkdAkl ?? "—").replace(/"/g, '""')}"`,
          item.unitsSold,
          `"${formatRupiah(item.revenue)}"`,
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

  const periodDays = overview?.periodDays ?? (globalPeriod === "weekly" ? 7 : 30)

  return (
    <div className="w-full flex flex-col gap-y-5">
      <section className="flex flex-col gap-y-3">
        <AdminPageHeader
          badge="Sistem aktif • Gudang Pusat Surabaya"
          badgeIcon={
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          }
          title="Portal Operasional Interdispo"
          subtitle="Pantau pesanan, penjualan, stok gudang, dan izin edar produk dalam satu tempat."
          actions={
            <div className="lg:text-right shrink-0 space-y-1 bg-white/10 lg:bg-transparent rounded-lg p-3 lg:p-0 border border-white/15 lg:border-0">
              <div className="text-xs text-white font-semibold">
                {operatorName}
              </div>
              <div className="text-xs text-slate-200 font-mono">
                {currentTime || "Memuat waktu WIB..."}
              </div>
              <div className="text-xs text-teal-200 font-medium">
                Gudang Rungkut, Surabaya
              </div>
            </div>
          }
        />

        {error ? (
          <AdminFeedbackBanner
            type="error"
            message={error}
            onClose={() => setError(null)}
          />
        ) : null}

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
              Ringkasan Penjualan &amp; Operasional
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: "var(--id-text-muted)" }}
            >
              Data real-time ({periodDays} hari terakhir •
              stok menipis &le; {lowStockThreshold} unit)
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
                  onClick={() => setGlobalPeriod(mode)}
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
                  {mode === "monthly" ? "30 Hari" : "7 Hari"}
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
              <option value="all">
                Semua Kategori ({availableCategories.length})
              </option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={loading}
              onClick={refresh}
              className="h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderColor: "var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              <ArrowPath className="w-3.5 h-3.5" />
              Muat Ulang
            </button>

            <button
              type="button"
              disabled={!canExportCsv}
              title={
                !canExportCsv ? "Perlu izin “Ekspor CSV Pesanan, Laporan & Opname”" : undefined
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

      <AdminKpiStrip items={kpiItems} loading={loading && !overview} />

      <section className="grid grid-cols-12 gap-4">
        <RevenueChartCard
          period={globalPeriod}
          onPeriodChange={setGlobalPeriod}
          hoveredBarIdx={hoveredBarIdx}
          onHoverBar={setHoveredBarIdx}
          points={chartPoints}
          kpis={overview?.kpis ?? null}
          periodDays={periodDays}
        />
        <OperationalQueuePanel
          queues={operationalQueues}
          lowStockItems={lowStockItems}
          lowStockThreshold={lowStockThreshold}
        />
      </section>

      <section className="grid grid-cols-12 gap-4">
        <TopProductsPanel
          products={filteredTopProducts}
          sort={topSalesSort}
          onSortChange={setTopSalesSort}
          periodDays={periodDays}
        />
        <CategorySalesPanel
          categories={categories}
          period={globalPeriod}
          onPeriodChange={setGlobalPeriod}
          periodDays={periodDays}
        />
      </section>

      <RecentOrdersTable orders={recentOrders} />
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
