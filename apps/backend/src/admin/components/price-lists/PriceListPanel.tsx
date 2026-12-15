import { Button, Table } from "@medusajs/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId } from "../../lib/format"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  type AdminSegmentedOption,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  Eye,
  PencilSquare,
  Plus,
  Tag,
  Trash,
} from "../ui"
import {
  formatPriceListPeriod,
  getPriceListPriceCount,
  getPriceListStatusMeta,
  getPriceListTypeLabel,
  type PriceListRecord,
  type PriceListStatusFilter,
} from "./types"

const STATUS_OPTIONS: AdminSegmentedOption<PriceListStatusFilter>[] = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "draft", label: "Draft" },
]

export interface PriceListPanelProps {
  priceLists: PriceListRecord[]
  total: number
  offset: number
  limit: number
  loading: boolean
  searchQuery: string
  statusFilter: PriceListStatusFilter
  onSearchChange: (q: string) => void
  onStatusFilterChange: (status: PriceListStatusFilter) => void
  onOffsetChange: (nextOffset: number) => void
  onCreatePriceList: () => void
  onEditPriceList: (record: PriceListRecord) => void
  onDeletePriceList: (record: PriceListRecord) => void
}

export function PriceListPanel({
  priceLists,
  total,
  offset,
  limit,
  loading,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onOffsetChange,
  onCreatePriceList,
  onEditPriceList,
  onDeletePriceList,
}: PriceListPanelProps) {
  const columns: AdminDataColumn<PriceListRecord>[] = [
    {
      key: "title",
      header: "Daftar Harga",
      render: (row) => (
        <div className="flex flex-col min-w-0">
          <span className="font-semibold text-ui-fg-base truncate">{row.title}</span>
          <span className="text-xs text-ui-fg-subtle line-clamp-1">
            {row.description || row.id}
          </span>
        </div>
      ),
    },
    {
      key: "type",
      header: "Tipe",
      render: (row) => (
        <AdminStatusBadge
          tone={row.type === "override" ? "info" : "neutral"}
          label={getPriceListTypeLabel(row.type)}
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const meta = getPriceListStatusMeta(row.status)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "period",
      header: "Periode Berlaku",
      render: (row) => (
        <span className="text-xs text-ui-fg-subtle">
          {formatPriceListPeriod(row.starts_at, row.ends_at)}
        </span>
      ),
    },
    {
      key: "prices",
      header: "Harga Khusus",
      align: "right",
      render: (row) => {
        const count = getPriceListPriceCount(row)
        return (
          <span className="text-sm font-medium text-ui-fg-base tabular-nums">
            {count} harga
          </span>
        )
      },
    },
    {
      key: "updated_at",
      header: "Diperbarui",
      render: (row) => (
        <span className="text-xs text-ui-fg-subtle">
          {formatDateTimeId(row.updated_at ?? null)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      width: 124,
      align: "right",
      render: (row) => {
        const detailPath = `/app/interdispo-price-lists/${encodeURIComponent(row.id)}`
        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Lihat Detail",
              icon: <Eye className="w-4 h-4" />,
              onClick: () => navigateAdmin(detailPath),
            },
            {
              label: "Edit Daftar Harga",
              icon: <PencilSquare className="w-4 h-4" />,
              onClick: () => onEditPriceList(row),
            },
            {
              label: "Buka Tampilan Lanjutan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              onClick: () => navigateAdmin("/app/price-lists"),
            },
          ],
        }
        const dangerGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Hapus Daftar Harga",
              icon: <Trash className="w-4 h-4" />,
              danger: true,
              onClick: () => onDeletePriceList(row),
            },
          ],
        }

        return (
          <div
            className="flex items-center justify-end gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="secondary"
              size="small"
              onClick={() => navigateAdmin(detailPath)}
            >
              <Eye className="w-3.5 h-3.5" />
              Detail
            </Button>
            <AdminActionMenu
              ariaLabel={`Aksi untuk daftar harga ${row.title}`}
              groups={[primaryGroup, dangerGroup]}
            />
          </div>
        )
      },
    },
  ]

  const hasPrev = offset > 0
  const hasNext = offset + limit < total
  const pageIndex = Math.floor(offset / limit)
  const pageCount = Math.max(1, Math.ceil(total / limit))
  const hasActiveFilter = Boolean(searchQuery.trim()) || statusFilter !== "all"

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari judul atau deskripsi daftar harga...",
        }}
        filters={
          <AdminSegmentedControl
            label="Filter status daftar harga"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={onStatusFilterChange}
          />
        }
        actions={
          <Button variant="secondary" size="small" onClick={onCreatePriceList}>
            <Plus className="w-4 h-4" />
            Buat Daftar Harga
          </Button>
        }
      />

      <AdminDataTable
        columns={columns}
        rows={priceLists}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) =>
          navigateAdmin(`/app/interdispo-price-lists/${encodeURIComponent(row.id)}`)
        }
        empty={
          <AdminEmptyState
            icon={<Tag className="w-5 h-5" />}
            title={
              hasActiveFilter
                ? "Tidak ada daftar harga yang cocok"
                : "Belum ada daftar harga"
            }
            description={
              hasActiveFilter
                ? "Coba ubah kata kunci pencarian atau filter status untuk melihat daftar harga lainnya."
                : "Buat daftar harga khusus untuk promo musiman, diskon rumah sakit, atau tarif kontrak grosir."
            }
            action={
              !hasActiveFilter ? (
                <Button variant="primary" size="small" onClick={onCreatePriceList}>
                  <Plus className="w-4 h-4" />
                  Buat Daftar Harga Pertama
                </Button>
              ) : undefined
            }
          />
        }
        footer={
          total > 0 ? (
            <Table.Pagination
              className="px-0 py-0"
              count={total}
              pageSize={limit}
              pageIndex={pageIndex}
              pageCount={pageCount}
              canPreviousPage={hasPrev && !loading}
              canNextPage={hasNext && !loading}
              previousPage={() => onOffsetChange(Math.max(0, offset - limit))}
              nextPage={() => onOffsetChange(offset + limit)}
              translations={{
                of: "dari",
                results: "daftar harga",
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
