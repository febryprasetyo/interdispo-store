import { Button } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { OpnameAuditTable } from "../../components/opname/opname-audit-table"
import {
  OpnameApplyModal,
  type OpnameApplyResult,
} from "../../components/opname/OpnameApplyModal"
import {
  type AdminInventoryItem,
  collectOpnameVariances,
  computeOpnameStats,
  exportOpnameCsv,
  filterOpnameRows,
  type OpnameFilterMode,
  type OpnameRow,
  parseStockLocations,
  type StockLocation,
  summarizeInventoryItem,
} from "../../components/opname/types"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
  ArrowDownTray,
  ArrowPath,
  CheckCircleSolid,
  CubeSolid,
  ExclamationCircleSolid,
  ListCheckbox,
} from "../../components/ui"
import { rbacFetch, useAdminAccess } from "../../lib/admin-access"
import "../../styles/interdispo-admin.css"

function StockOpnameContent() {
  const { can } = useAdminAccess()
  const canAdjustInventory = can("action.adjust_inventory")
  const canExportCsv = can("action.export_csv")

  const [rows, setRows] = useState<OpnameRow[]>([])
  const [locations, setLocations] = useState<StockLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [physicalCounts, setPhysicalCounts] = useState<Record<string, string>>({})
  const [searchQuery, setSearchQuery] = useState("")
  const [filterMode, setFilterMode] = useState<OpnameFilterMode>("all")
  const [toast, setToast] = useState<string | null>(null)
  const [applyModalOpen, setApplyModalOpen] = useState(false)

  const loadInventory = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [invRes, locRes] = await Promise.all([
        rbacFetch("/admin/inventory-items?limit=100"),
        rbacFetch("/admin/stock-locations"),
      ])
      if (!invRes.ok) throw new Error(`Gagal memuat data inventaris (${invRes.status})`)
      const invJson = (await invRes.json()) as { inventory_items?: AdminInventoryItem[] }
      const items = Array.isArray(invJson.inventory_items) ? invJson.inventory_items : []
      setRows(items.map(summarizeInventoryItem))

      if (locRes.ok) {
        const locJson = (await locRes.json()) as {
          stock_locations?: Array<{ id?: string; name?: string }>
        }
        setLocations(parseStockLocations(locJson.stock_locations))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data stok. Silakan coba lagi.")
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadInventory()
  }, [loadInventory])

  const stats = useMemo(() => computeOpnameStats(rows, physicalCounts), [rows, physicalCounts])
  const variances = useMemo(() => collectOpnameVariances(rows, physicalCounts), [rows, physicalCounts])
  const filteredRows = useMemo(
    () => filterOpnameRows(rows, physicalCounts, filterMode, searchQuery),
    [rows, physicalCounts, filterMode, searchQuery]
  )

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Total SKU Gudang",
        value: String(stats.totalSkus),
        sub: `${new Intl.NumberFormat("id-ID").format(stats.totalUnits)} total unit tercatat`,
        accent: "var(--id-primary)",
        icon: <CubeSolid className="w-4 h-4" />,
      },
      {
        label: "Stok Kritis (< 20 Unit)",
        value: String(stats.criticalCount),
        sub: "Prioritas restock & verifikasi fisik",
        accent: "var(--tag-orange-text)",
        icon: <ExclamationCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Progres Hitung Sesi Ini",
        value: `${stats.auditedCount} / ${stats.totalSkus}`,
        sub: "SKU yang sudah diisi stok fisiknya",
        accent: "var(--id-brand-teal)",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "SKU dengan Selisih",
        value: String(stats.varianceCount),
        sub:
          stats.varianceCount > 0
            ? "Siap diterapkan ke stok sistem"
            : "Belum ada selisih ditemukan",
        accent: "var(--tag-red-text)",
        icon: <ExclamationCircleSolid className="w-4 h-4" />,
      },
    ],
    [stats]
  )

  const handleExportCsv = () => {
    if (!canExportCsv) {
      setToast("Anda belum memiliki izin ekspor CSV untuk mengunduh berita acara.")
      return
    }
    exportOpnameCsv(rows, physicalCounts)
    setToast("Berita Acara Stock Opname berhasil diekspor ke CSV.")
  }

  const handleAutoFillMatches = () => {
    if (!canAdjustInventory) {
      setToast("Anda belum memiliki izin penyesuaian stok untuk mengubah stok fisik.")
      return
    }
    const next: Record<string, string> = {}
    for (const row of rows) next[row.id] = String(row.stocked)
    setPhysicalCounts(next)
    setToast("Seluruh stok fisik diisi sesuai stok sistem sebagai baseline audit.")
  }

  const handleApplied = (result: OpnameApplyResult) => {
    if (result.failedCount === 0) {
      setPhysicalCounts({})
      setToast(
        `${result.appliedCount} SKU berhasil disesuaikan pada ${result.locationName}.`
      )
    }
    void loadInventory()
  }

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Audit Inventaris • Gudang Pusat Surabaya"
        badgeIcon={<ListCheckbox className="w-4 h-4" />}
        title="Stock Opname Produk Medis"
        subtitle="Bandingkan stok sistem dengan hasil hitung fisik di rak gudang, terapkan penyesuaian stok, atau unduh berita acara CSV."
        actions={
          <>
            <Button variant="secondary" size="small" onClick={() => void loadInventory()}>
              <ArrowPath className="w-3.5 h-3.5" />
              Muat Ulang Stok
            </Button>
            <Button
              variant="secondary"
              size="small"
              onClick={handleExportCsv}
              disabled={rows.length === 0 || !canExportCsv}
              title={!canExportCsv ? "Perlu izin ekspor CSV" : undefined}
            >
              <ArrowDownTray className="w-3.5 h-3.5" />
              Ekspor Berita Acara CSV
            </Button>
            <Button
              size="small"
              onClick={() => setApplyModalOpen(true)}
              disabled={loading || variances.length === 0 || !canAdjustInventory}
              title={
                !canAdjustInventory
                  ? "Perlu izin penyesuaian stok untuk menerapkan opname"
                  : variances.length === 0
                    ? "Isi stok fisik dengan selisih terlebih dahulu"
                    : undefined
              }
            >
              <CheckCircleSolid className="w-3.5 h-3.5" />
              Terapkan Penyesuaian Stok
            </Button>
          </>
        }
      />

      {toast && <AdminFeedbackBanner type="info" message={toast} onClose={() => setToast(null)} />}
      <AdminKpiStrip items={kpiItems} loading={loading} columns={4} />
      {error && <AdminFeedbackBanner type="error" message={error} onClose={() => setError(null)} />}

      <OpnameAuditTable
        rows={filteredRows}
        loading={loading}
        physicalCounts={physicalCounts}
        onPhysicalCountChange={(id, value) =>
          setPhysicalCounts((prev) => ({ ...prev, [id]: value }))
        }
        filterMode={filterMode}
        onFilterModeChange={setFilterMode}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onAutoFillMatches={handleAutoFillMatches}
        onResetInputs={() => {
          setPhysicalCounts({})
          setToast("Input perhitungan fisik berhasil direset.")
        }}
        canAdjustInventory={canAdjustInventory}
      />

      <OpnameApplyModal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        variances={variances}
        locations={locations}
        onApplied={handleApplied}
      />
    </div>
  )
}

export default function StockOpnamePage() {
  return (
    <RoutePermissionGuard requiredPermission="module.inventory">
      <StockOpnameContent />
    </RoutePermissionGuard>
  )
}
