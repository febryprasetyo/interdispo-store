import { Table } from "@medusajs/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  Eye,
  Trash,
} from "../ui"
import {
  DRAFT_ORDER_SEGMENT_OPTIONS,
  type DraftOrderListSegment,
  type DraftOrderRecord,
  getDraftOrderStatusMeta,
  isDraftOrderCompleted,
  resolveDraftCustomerName,
} from "./types"

export interface DraftOrderListPanelProps {
  draftOrders: DraftOrderRecord[]
  total: number
  offset: number
  limit: number
  loading: boolean
  segment: DraftOrderListSegment
  searchQuery: string
  onSearchChange: (q: string) => void
  onSegmentChange: (next: DraftOrderListSegment) => void
  onOffsetChange: (nextOffset: number) => void
  onRequestConvert: (draft: DraftOrderRecord) => void
  onRequestDelete: (draft: DraftOrderRecord) => void
}

function summarizeDraftItems(draft: DraftOrderRecord): { countText: string; summaryText: string } {
  const count = draft.items.length
  if (count === 0) {
    return { countText: "0 item", summaryText: "Belum ada item produk" }
  }
  const totalQty = draft.items.reduce((sum, item) => sum + item.quantity, 0)
  const firstTitle = draft.items[0]?.title || "Produk"
  const extraCount = count - 1
  return {
    countText: `${count} item (${totalQty} unit)`,
    summaryText: extraCount > 0 ? `${firstTitle} +${extraCount} lainnya` : firstTitle,
  }
}

/**
 * Standard UI Kit v2 draft orders list panel with segmented status filter, search,
 * 6 operational columns, overflow action menu, empty state, skeleton loading, and pagination.
 */
export function DraftOrderListPanel({
  draftOrders,
  total,
  offset,
  limit,
  loading,
  segment,
  searchQuery,
  onSearchChange,
  onSegmentChange,
  onOffsetChange,
  onRequestConvert,
  onRequestDelete,
}: DraftOrderListPanelProps) {
  const columns: AdminDataColumn<DraftOrderRecord>[] = [
    {
      key: "draft",
      header: "Draf Pesanan",
      render: (row) => (
        <div className="flex flex-col py-0.5">
          <span className="font-mono text-xs font-semibold text-ui-fg-base">
            {row.displayId}
          </span>
          <span className="text-[11px] text-ui-fg-muted">
            {formatDateTimeId(row.created_at)}
          </span>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Pelanggan",
      render: (row) => (
        <div className="flex flex-col py-0.5">
          <span className="font-semibold text-ui-fg-base">
            {resolveDraftCustomerName(row)}
          </span>
          <span className="text-xs text-ui-fg-subtle">
            {row.email || "—"}
          </span>
        </div>
      ),
    },
    {
      key: "items",
      header: "Item",
      render: (row) => {
        const { countText, summaryText } = summarizeDraftItems(row)
        return (
          <div className="flex flex-col py-0.5 max-w-[260px]">
            <span className="text-xs font-medium text-ui-fg-base">
              {countText}
            </span>
            <span className="text-xs text-ui-fg-subtle truncate" title={summaryText}>
              {summaryText}
            </span>
          </div>
        )
      },
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      mono: true,
      render: (row) => (
        <span className="font-semibold text-ui-fg-base whitespace-nowrap">
          {formatRupiah(row.total)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const meta = getDraftOrderStatusMeta(row.status)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => {
        const completed = isDraftOrderCompleted(row.status)
        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Lihat Detail",
              icon: <Eye className="w-4 h-4" />,
              onClick: () =>
                navigateAdmin(`/app/interdispo-draft-orders/${encodeURIComponent(row.id)}`),
            },
            {
              label: "Konversi ke Pesanan",
              icon: <CheckCircleSolid className="w-4 h-4" />,
              disabled: completed,
              onClick: () => onRequestConvert(row),
            },
          ],
        }
        const dangerAndAdvancedGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Hapus Draf",
              icon: <Trash className="w-4 h-4" />,
              danger: true,
              disabled: completed,
              onClick: () => onRequestDelete(row),
            },
            {
              label: "Buka Tampilan Lanjutan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              onClick: () => navigateAdmin(`/app/draft-orders/${encodeURIComponent(row.id)}`),
            },
          ],
        }

        return (
          <div
            className="inline-flex items-center justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <AdminActionMenu
              ariaLabel={`Aksi untuk draf ${row.displayId}`}
              groups={[primaryGroup, dangerAndAdvancedGroup]}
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

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari nomor draf, nama, atau email pelanggan...",
        }}
        filters={
          <AdminSegmentedControl
            label="Filter status draf pesanan"
            options={DRAFT_ORDER_SEGMENT_OPTIONS}
            value={segment}
            onChange={onSegmentChange}
          />
        }
      />

      <AdminDataTable
        columns={columns}
        rows={draftOrders}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) =>
          navigateAdmin(`/app/interdispo-draft-orders/${encodeURIComponent(row.id)}`)
        }
        empty={
          <AdminEmptyState
            title="Belum ada draf pesanan sesuai filter"
            description="Buat draf pesanan baru untuk penawaran B2B atau ubah kata kunci pencarian Anda."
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
                results: "draf",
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
