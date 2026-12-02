import { useCallback, useEffect, useMemo, useState } from "react"
import { OpnameAuditTable } from "../../components/opname/opname-audit-table"
import {
  type AdminInventoryItem,
  computeOpnameStats,
  exportOpnameCsv,
  type OpnameFilterMode,
  type OpnameRow,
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
import { useAdminAccess } from "../../lib/admin-access"
import "../../styles/interdispo-admin.css"

function StockOpnameContent() {
  const { can } = useAdminAccess()
  const canAdjustInventory = can("action.adjust_inventory")
  const canExportCsv = can("action.export_csv")
  const [rows, setRows] = useState<OpnameRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [physicalCounts, setPhysicalCounts] = useState<Record<string, string>>(
    {}
  )
  const [searchQuery, setSearchQuery] = useState("")
  const [filterMode, setFilterMode] = useState<OpnameFilterMode>("all")
  const [toast, setToast] = useState<string | null>(null)

  const loadInventory = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/admin/inventory-items?limit=100", {
        credentials: "include",
      })
      if (!res.ok) {
        throw new Error(`Gagal memuat data inventaris (${res.status})`)
      }
      const json = (await res.json()) as {
        inventory_items?: AdminInventoryItem[]
      }
      const items = Array.isArray(json.inventory_items)
        ? json.inventory_items
        : []
      setRows(items.map(summarizeInventoryItem))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data stok. Silakan coba lagi."
      )
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadInventory()
  }, [loadInventory])

  const stats = useMemo(
    () => computeOpnameStats(rows, physicalCounts),
    [rows, physicalCounts]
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
        accent: "#d97706",
        icon: <ExclamationCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Progres Hitung Sesi Ini",
        value: `${stats.auditedCount} / ${stats.totalSkus}`,
        sub: "SKU yang sudah diisi stok fisiknya",
        accent: "var(--id-teal)",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "SKU dengan Selisih",
        value: String(stats.varianceCount),
        sub:
          stats.varianceCount > 0
            ? "Perlu penyesuaian stok manual"
            : "Belum ada selisih ditemukan",
        accent: "#dc2626",
        icon: <ExclamationCircleSolid className="w-4 h-4" />,
      },
    ],
    [stats]
  )

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return rows.filter((row) => {
      const raw = physicalCounts[row.id]
      const hasAudit = raw !== undefined && raw.trim() !== ""
      const parsed = hasAudit ? Number(raw) : null
      const hasVariance =
        hasAudit &&
        parsed !== null &&
        Number.isFinite(parsed) &&
        parsed !== row.stocked

      if (filterMode === "critical" && row.available >= 20) return false
      if (filterMode === "audited" && !hasAudit) return false
      if (filterMode === "variance" && !hasVariance) return false
      if (!q) return true
      return (
        row.sku.toLowerCase().includes(q) || row.title.toLowerCase().includes(q)
      )
    })
  }, [rows, physicalCounts, searchQuery, filterMode])

  const handleExportCsv = () => {
    if (!canExportCsv) {
      setToast("Anda belum punya izin “Ekspor CSV Pesanan, Laporan & Opname” untuk mengekspor CSV.")
      return
    }
    exportOpnameCsv(rows, physicalCounts)
    setToast("Berita Acara Stock Opname berhasil diekspor ke CSV.")
  }

  const handleAutoFillMatches = () => {
    if (!canAdjustInventory) {
      setToast(
        "Anda belum punya izin “Sesuaikan Stok Fisik & Simpan Opname” untuk mengubah stok fisik."
      )
      return
    }
    const next: Record<string, string> = {}
    for (const row of rows) {
      next[row.id] = String(row.stocked)
    }
    setPhysicalCounts(next)
    setToast(
      "Seluruh stok fisik diisi sesuai stok sistem sebagai baseline audit."
    )
  }

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Audit Inventaris • Gudang Pusat Surabaya"
        badgeIcon={<ListCheckbox className="w-4 h-4" />}
        title="Stock Opname Produk Medis"
        subtitle="Bandingkan stok sistem dengan hasil hitung fisik di rak gudang, temukan selisih otomatis, lalu unduh berita acara (CSV)."
        actions={
          <>
            <button
              type="button"
              onClick={() => void loadInventory()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.16)",
                border: "1px solid rgba(255, 255, 255, 0.28)",
                color: "#ffffff",
              }}
            >
              <ArrowPath className="w-3.5 h-3.5" />
              Muat Ulang Stok
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={rows.length === 0 || !canExportCsv}
              title={
                !canExportCsv ? "Perlu izin “Ekspor CSV Pesanan, Laporan & Opname”" : undefined
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "#ffffff",
                color: "#01244d",
              }}
            >
              <ArrowDownTray className="w-3.5 h-3.5" />
              Ekspor Berita Acara CSV
            </button>
          </>
        }
      />

      {toast && (
        <AdminFeedbackBanner
          type="info"
          message={toast}
          onClose={() => setToast(null)}
        />
      )}

      <AdminKpiStrip items={kpiItems} loading={loading} columns={4} />

      {error && (
        <AdminFeedbackBanner
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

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
