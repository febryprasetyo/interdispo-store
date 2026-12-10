import { Button, Table } from "@medusajs/ui"
import { useMemo } from "react"
import { formatDateId, isDateExpired } from "../../lib/format"
import {
  AdminActionMenu,
  AdminDataTable,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  AdminStatusBadge,
  DocumentText,
  ExclamationCircle,
  MedusaSelect,
  PencilSquare,
  Plus,
  Trash,
  type AdminDataColumn,
  type AdminSegmentedOption,
} from "../ui"
import type {
  MasterAkdJenisFilter,
  MasterAkdRecord,
  MasterAkdStatusFilter,
} from "./types"

const JENIS_FILTER_OPTIONS: AdminSegmentedOption<MasterAkdJenisFilter>[] = [
  { value: "ALL", label: "Semua" },
  { value: "AKD", label: "AKD" },
  { value: "AKL", label: "AKL" },
]

export interface MasterAkdTableProps {
  items: MasterAkdRecord[]
  filteredItems: MasterAkdRecord[]
  paginatedItems: MasterAkdRecord[]
  loading: boolean
  error: string | null
  searchQuery: string
  onSearchChange: (value: string) => void
  jenisFilter: MasterAkdJenisFilter
  onJenisFilterChange: (value: MasterAkdJenisFilter) => void
  statusFilter: MasterAkdStatusFilter
  onStatusFilterChange: (value: MasterAkdStatusFilter) => void
  pageIndex: number
  pageSize: number
  pageCount: number
  onPageChange: (nextPage: number) => void
  onResetFilters: () => void
  onCreate: () => void
  onRetry: () => void
  onEdit: (item: MasterAkdRecord) => void
  onDelete: (item: MasterAkdRecord) => void
  canManageMasterAkd?: boolean
}

/**
 * UI Kit v2 filterable, paginated data table for Kemenkes RI Master Izin Edar (AKD/AKL) records.
 */
export function MasterAkdTable({
  items,
  filteredItems,
  paginatedItems,
  loading,
  error,
  searchQuery,
  onSearchChange,
  jenisFilter,
  onJenisFilterChange,
  statusFilter,
  onStatusFilterChange,
  pageIndex,
  pageSize,
  pageCount,
  onPageChange,
  onResetFilters,
  onCreate,
  onRetry,
  onEdit,
  onDelete,
  canManageMasterAkd = true,
}: MasterAkdTableProps) {
  const columns = useMemo<AdminDataColumn<MasterAkdRecord>[]>(
    () => [
      {
        key: "nomor_izin",
        header: "Nomor Izin Edar",
        mono: true,
        render: (item) => (
          <span
            className="font-mono text-[13px] font-semibold whitespace-nowrap"
            style={{ color: "var(--id-heading)" }}
          >
            {item.nomor_izin}
          </span>
        ),
      },
      {
        key: "jenis",
        header: "Jenis",
        width: 96,
        render: (item) => (
          <AdminStatusBadge
            tone={item.jenis === "AKD" ? "success" : "info"}
            label={item.jenis}
          />
        ),
      },
      {
        key: "nama_produk",
        header: "Nama Produk Sesuai Izin",
        render: (item) => (
          <div
            className="text-sm font-medium max-w-xl"
            style={{ color: "var(--id-text)" }}
          >
            {item.nama_produk}
          </div>
        ),
      },
      {
        key: "masa_berlaku",
        header: "Masa Berlaku",
        render: (item) => {
          const expired = isDateExpired(item.masa_berlaku)
          return (
            <div className="inline-flex items-center gap-2 whitespace-nowrap text-sm">
              <span
                style={{
                  color: expired ? "var(--id-danger, #ef4444)" : "var(--id-text-muted)",
                  fontWeight: expired ? 600 : 400,
                }}
              >
                {formatDateId(item.masa_berlaku)}
              </span>
              {expired ? (
                <AdminStatusBadge tone="danger" label="Kedaluwarsa" />
              ) : null}
            </div>
          )
        },
      },
      {
        key: "status",
        header: "Status",
        width: 112,
        render: (item) => (
          <AdminStatusBadge
            tone={item.is_active ? "success" : "neutral"}
            label={item.is_active ? "Aktif" : "Nonaktif"}
          />
        ),
      },
      {
        key: "actions",
        header: "Aksi",
        align: "right",
        width: 72,
        render: (item) => (
          <div className="flex justify-end">
            <AdminActionMenu
              ariaLabel={`Aksi untuk ${item.nomor_izin}`}
              disabled={!canManageMasterAkd}
              groups={[
                {
                  actions: [
                    {
                      label: "Ubah Izin Edar",
                      icon: <PencilSquare className="w-4 h-4" />,
                      disabled: !canManageMasterAkd,
                      onClick: () => onEdit(item),
                    },
                  ],
                },
                {
                  actions: [
                    {
                      label: "Hapus Izin Edar",
                      icon: <Trash className="w-4 h-4" />,
                      danger: true,
                      disabled: !canManageMasterAkd,
                      onClick: () => onDelete(item),
                    },
                  ],
                },
              ]}
            />
          </div>
        ),
      },
    ],
    [canManageMasterAkd, onEdit, onDelete]
  )

  const hasActiveFilter =
    Boolean(searchQuery.trim()) || jenisFilter !== "ALL" || statusFilter !== "ALL"

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari nomor izin atau nama produk...",
        }}
        filters={
          <>
            <AdminSegmentedControl
              label="Filter jenis izin edar"
              options={JENIS_FILTER_OPTIONS}
              value={jenisFilter}
              onChange={onJenisFilterChange}
            />
            <div className="w-40">
              <MedusaSelect
                size="small"
                value={statusFilter}
                onValueChange={(value) =>
                  onStatusFilterChange(value as MasterAkdStatusFilter)
                }
              >
                <MedusaSelect.Trigger aria-label="Filter status izin edar">
                  <MedusaSelect.Value placeholder="Semua Status" />
                </MedusaSelect.Trigger>
                <MedusaSelect.Content>
                  <MedusaSelect.Item value="ALL">Semua Status</MedusaSelect.Item>
                  <MedusaSelect.Item value="ACTIVE">Aktif Saja</MedusaSelect.Item>
                  <MedusaSelect.Item value="INACTIVE">Nonaktif Saja</MedusaSelect.Item>
                </MedusaSelect.Content>
              </MedusaSelect>
            </div>
          </>
        }
        actions={
          <span
            className="text-xs font-medium"
            style={{ color: "var(--id-text-muted)" }}
          >
            Menampilkan {filteredItems.length} dari {items.length} data
          </span>
        }
      />

      {error ? (
        <div
          className="m-4 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-3"
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            color: "var(--id-danger, #ef4444)",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ExclamationCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">{error}</span>
          </div>
          <Button variant="secondary" size="small" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : null}

      <AdminDataTable
        columns={columns}
        rows={paginatedItems}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={canManageMasterAkd ? onEdit : undefined}
        empty={
          items.length === 0 ? (
            <AdminEmptyState
              icon={<DocumentText className="w-6 h-6" />}
              title="Belum ada data nomor izin edar"
              description="Tambahkan nomor izin edar Kemenkes RI (AKD/AKL) sebagai referensi terpusat katalog produk."
              action={
                canManageMasterAkd ? (
                  <Button size="small" onClick={onCreate}>
                    <Plus className="w-4 h-4" />
                    Tambah Nomor Izin
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <AdminEmptyState
              icon={<DocumentText className="w-6 h-6" />}
              title="Tidak ada izin edar yang sesuai"
              description="Ubah kata kunci pencarian atau reset filter jenis dan status untuk melihat data lainnya."
              action={
                hasActiveFilter ? (
                  <Button variant="secondary" size="small" onClick={onResetFilters}>
                    Reset Filter
                  </Button>
                ) : undefined
              }
            />
          )
        }
        footer={
          filteredItems.length > 0 ? (
            <Table.Pagination
              className="px-0 py-0"
              count={filteredItems.length}
              pageSize={pageSize}
              pageIndex={pageIndex}
              pageCount={pageCount}
              canPreviousPage={pageIndex > 0 && !loading}
              canNextPage={pageIndex + 1 < pageCount && !loading}
              previousPage={() => onPageChange(Math.max(0, pageIndex - 1))}
              nextPage={() => onPageChange(Math.min(pageCount - 1, pageIndex + 1))}
              translations={{
                of: "dari",
                results: "izin edar",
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
