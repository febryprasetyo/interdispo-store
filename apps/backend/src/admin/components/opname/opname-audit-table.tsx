import { Button, Input, Table } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import {
  type AdminDataColumn,
  AdminDataTable,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  AdminStatusBadge,
} from "../ui"
import {
  OPNAME_FILTER_TABS,
  type OpnameFilterMode,
  type OpnameRow,
} from "./types"

const PAGE_SIZE = 20

export interface OpnameAuditTableProps {
  rows: OpnameRow[]
  loading: boolean
  physicalCounts: Record<string, string>
  onPhysicalCountChange: (id: string, value: string) => void
  filterMode: OpnameFilterMode
  onFilterModeChange: (mode: OpnameFilterMode) => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  onAutoFillMatches: () => void
  onResetInputs: () => void
  canAdjustInventory?: boolean
}

export function OpnameAuditTable({
  rows,
  loading,
  physicalCounts,
  onPhysicalCountChange,
  filterMode,
  onFilterModeChange,
  searchQuery,
  onSearchQueryChange,
  onAutoFillMatches,
  onResetInputs,
  canAdjustInventory = true,
}: OpnameAuditTableProps) {
  const [pageIndex, setPageIndex] = useState(0)

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))

  useEffect(() => {
    setPageIndex(0)
  }, [filterMode, searchQuery])

  useEffect(() => {
    if (pageIndex >= pageCount) {
      setPageIndex(Math.max(0, pageCount - 1))
    }
  }, [pageIndex, pageCount])

  const paginatedRows = useMemo(() => {
    const start = pageIndex * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [rows, pageIndex])

  const columns: AdminDataColumn<OpnameRow>[] = useMemo(
    () => [
      {
        key: "sku",
        header: "SKU",
        mono: true,
        width: 150,
        render: (row) => (
          <span
            className="font-mono text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            {row.sku}
          </span>
        ),
      },
      {
        key: "title",
        header: "Item Produk",
        render: (row) => (
          <span
            className="text-xs font-medium"
            style={{ color: "var(--id-text)" }}
          >
            {row.title}
          </span>
        ),
      },
      {
        key: "stocked",
        header: "Stok Sistem",
        align: "right",
        mono: true,
        width: 110,
        render: (row) => (
          <span
            className="font-mono text-xs font-semibold"
            style={{ color: "var(--id-text)" }}
          >
            {row.stocked}
          </span>
        ),
      },
      {
        key: "reserved",
        header: "Reservasi",
        align: "right",
        mono: true,
        width: 100,
        render: (row) => (
          <span
            className="font-mono text-xs"
            style={{ color: "var(--id-text-muted)" }}
          >
            {row.reserved}
          </span>
        ),
      },
      {
        key: "available",
        header: "Tersedia",
        align: "right",
        mono: true,
        width: 100,
        render: (row) => (
          <span
            className="font-mono text-xs font-semibold"
            style={{
              color:
                row.available < 20
                  ? "var(--tag-orange-text)"
                  : "var(--id-brand-teal)",
            }}
          >
            {row.available}
          </span>
        ),
      },
      {
        key: "physical",
        header: "Stok Fisik (Audit)",
        width: 150,
        render: (row) => {
          const raw = physicalCounts[row.id] ?? ""
          return (
            <div className="w-28" onClick={(e) => e.stopPropagation()}>
              <Input
                type="number"
                size="small"
                min={0}
                disabled={!canAdjustInventory}
                title={
                  !canAdjustInventory
                    ? "Perlu izin penyesuaian stok untuk mengisi hasil hitung fisik"
                    : undefined
                }
                value={raw}
                onChange={(e) => onPhysicalCountChange(row.id, e.target.value)}
                placeholder={String(row.stocked)}
                className="font-mono text-xs"
              />
            </div>
          )
        },
      },
      {
        key: "status",
        header: "Selisih & Status",
        width: 150,
        render: (row) => {
          const raw = physicalCounts[row.id] ?? ""
          const hasInput = raw.trim() !== "" && Number.isFinite(Number(raw))
          const variance = hasInput ? Number(raw) - row.stocked : null

          if (variance === null) {
            return <AdminStatusBadge tone="neutral" label="Belum dihitung" />
          }
          if (variance === 0) {
            return <AdminStatusBadge tone="success" label="Sesuai (0)" />
          }
          if (variance < 0) {
            return (
              <AdminStatusBadge tone="danger" label={`${variance} unit`} />
            )
          }
          return (
            <AdminStatusBadge tone="warning" label={`+${variance} unit`} />
          )
        },
      },
    ],
    [physicalCounts, canAdjustInventory, onPhysicalCountChange]
  )

  return (
    <AdminPanel
      title="Lembar Kerja Stock Opname"
      description="Masukkan jumlah fisik hasil perhitungan di rak gudang untuk menghitung selisih otomatis."
      padding="flush"
    >
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchQueryChange,
          placeholder: "Cari SKU atau nama item...",
        }}
        filters={
          <AdminSegmentedControl
            label="Filter status audit stok"
            options={OPNAME_FILTER_TABS}
            value={filterMode}
            onChange={onFilterModeChange}
          />
        }
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="small"
              disabled={!canAdjustInventory || loading || rows.length === 0}
              title={
                !canAdjustInventory
                  ? "Perlu izin penyesuaian stok untuk mengisi baseline sistem"
                  : undefined
              }
              onClick={onAutoFillMatches}
            >
              Samakan dengan Sistem
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="small"
              disabled={loading}
              onClick={onResetInputs}
            >
              Reset Input
            </Button>
          </>
        }
      />

      <AdminDataTable
        columns={columns}
        rows={paginatedRows}
        getRowId={(row) => row.id}
        loading={loading}
        empty={
          <AdminEmptyState
            title="Tidak ada item inventaris yang cocok"
            description="Ubah kata kunci pencarian atau pilih segmen filter lain untuk melihat daftar SKU gudang."
          />
        }
        footer={
          rows.length > 0 ? (
            <Table.Pagination
              className="px-0 py-0"
              count={rows.length}
              pageSize={PAGE_SIZE}
              pageIndex={pageIndex}
              pageCount={pageCount}
              canPreviousPage={pageIndex > 0 && !loading}
              canNextPage={pageIndex + 1 < pageCount && !loading}
              previousPage={() => setPageIndex((prev) => Math.max(0, prev - 1))}
              nextPage={() =>
                setPageIndex((prev) => Math.min(pageCount - 1, prev + 1))
              }
              translations={{
                of: "dari",
                results: "SKU",
                pages: "halaman",
                prev: "Sebelumnya",
                next: "Berikutnya",
              }}
            />
          ) : null
        }
      />
    </AdminPanel>
  )
}
