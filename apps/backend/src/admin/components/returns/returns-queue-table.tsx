import { Button, Table } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateId, formatRupiah } from "../../lib/format"
import {
  AdminActionMenu,
  type AdminDataColumn,
  AdminDataTable,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  ArrowUturnLeft,
  Eye,
  MediaPlay,
} from "../ui"
import {
  formatReturnItemsSummary,
  getReturnStatusMeta,
  RETURN_STATUS_TABS,
  type ReturnClaimRecord,
  type ReturnClaimStatus,
  type ReturnListCounts,
} from "./types"

const PAGE_SIZE = 15

export interface ReturnsQueueTableProps {
  claims: ReturnClaimRecord[]
  counts?: ReturnListCounts
  loading?: boolean
  statusFilter: "all" | ReturnClaimStatus
  onStatusFilterChange: (status: "all" | ReturnClaimStatus) => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  onOpenVideoPreview?: (claim: ReturnClaimRecord) => void
}

/**
 * Full-width UI Kit v2 queue table for customer return & refund claims.
 */
export function ReturnsQueueTable({
  claims,
  counts,
  loading = false,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  onOpenVideoPreview,
}: ReturnsQueueTableProps) {
  const [pageIndex, setPageIndex] = useState(0)

  useEffect(() => {
    setPageIndex(0)
  }, [statusFilter, searchQuery])

  const pageCount = Math.max(1, Math.ceil(claims.length / PAGE_SIZE))
  const safePageIndex = Math.min(pageIndex, pageCount - 1)
  const paginatedClaims = useMemo(
    () => claims.slice(safePageIndex * PAGE_SIZE, (safePageIndex + 1) * PAGE_SIZE),
    [claims, safePageIndex]
  )

  const statusOptions = useMemo(
    () =>
      RETURN_STATUS_TABS.map((tab) => {
        const count = counts ? counts[tab.id] : undefined
        return {
          value: tab.id,
          label:
            typeof count === "number" && count > 0
              ? `${tab.label} (${count})`
              : tab.label,
        }
      }),
    [counts]
  )

  const openDetail = (claimId: string) => {
    navigateAdmin(`/app/returns/${encodeURIComponent(claimId)}`)
  }

  const openOrder = (orderId: string) => {
    navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(orderId)}`)
  }

  const columns = useMemo<AdminDataColumn<ReturnClaimRecord>[]>(
    () => [
      {
        key: "claim_order",
        header: "ID Klaim & Pesanan",
        render: (claim) => (
          <div className="py-2 flex flex-col gap-0.5">
            <span
              className="font-mono text-xs font-semibold"
              style={{ color: "var(--id-heading)" }}
            >
              {claim.id}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                openOrder(claim.order_id)
              }}
              className="text-left font-mono text-xs font-medium hover:underline w-fit cursor-pointer"
              style={{ color: "var(--id-primary)" }}
            >
              Pesanan {claim.display_id}
            </button>
            <span
              className="text-[11px]"
              style={{ color: "var(--id-text-muted)" }}
            >
              {formatDateId(claim.created_at)}
            </span>
          </div>
        ),
      },
      {
        key: "customer_item",
        header: "Pelanggan & Item",
        render: (claim) => (
          <div className="py-2 flex flex-col gap-0.5 max-w-[300px]">
            <span
              className="text-xs font-semibold truncate"
              style={{ color: "var(--id-heading)" }}
            >
              {claim.customer_name}
            </span>
            <span
              className="text-xs truncate"
              style={{ color: "var(--id-text)" }}
            >
              {formatReturnItemsSummary(claim.items)}
            </span>
            <span
              className="text-[11px] truncate"
              style={{ color: "var(--id-text-muted)" }}
            >
              Alasan: {claim.reason}
            </span>
          </div>
        ),
      },
      {
        key: "video_evidence",
        header: "Bukti Video",
        render: (claim) => {
          const hasVideo = Boolean(claim.unboxing_video_url?.trim())
          return (
            <div className="py-2 flex flex-col items-start gap-1.5">
              <AdminStatusBadge
                tone={hasVideo ? "success" : "danger"}
                label={hasVideo ? "Video Tersedia" : "Tidak Ada Video"}
              />
              {hasVideo ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpenVideoPreview?.(claim)
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer"
                  style={{ color: "var(--id-teal)" }}
                >
                  <MediaPlay className="w-3 h-3" />
                  Pratinjau Video
                </button>
              ) : null}
            </div>
          )
        },
      },
      {
        key: "refund_amount",
        header: "Nilai Refund",
        align: "right",
        mono: true,
        render: (claim) => (
          <span
            className="font-mono text-xs font-semibold tabular-nums"
            style={{ color: "var(--id-heading)" }}
          >
            {formatRupiah(claim.refund_amount)}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (claim) => {
          const meta = getReturnStatusMeta(claim.status)
          return <AdminStatusBadge tone={meta.tone} label={meta.label} />
        },
      },
      {
        key: "actions",
        header: "Aksi",
        align: "right",
        render: (claim) => {
          const hasVideo = Boolean(claim.unboxing_video_url?.trim())
          return (
            <div
              className="flex items-center justify-end gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                variant="secondary"
                size="small"
                onClick={() => openDetail(claim.id)}
              >
                Tinjau
              </Button>
              <AdminActionMenu
                ariaLabel={`Aksi klaim ${claim.display_id}`}
                groups={[
                  {
                    actions: [
                      {
                        label: "Buka Detail QA",
                        icon: <Eye className="w-4 h-4" />,
                        onClick: () => openDetail(claim.id),
                      },
                      {
                        label: "Pratinjau Video",
                        icon: <MediaPlay className="w-4 h-4" />,
                        disabled: !hasVideo,
                        onClick: () => onOpenVideoPreview?.(claim),
                      },
                      {
                        label: "Lihat Pesanan",
                        icon: <ArrowUpRightOnBox className="w-4 h-4" />,
                        onClick: () => openOrder(claim.order_id),
                      },
                    ],
                  },
                ]}
              />
            </div>
          )
        },
      },
    ],
    [onOpenVideoPreview]
  )

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        filters={
          <AdminSegmentedControl
            label="Filter status klaim retur"
            options={statusOptions}
            value={statusFilter}
            onChange={onStatusFilterChange}
          />
        }
        search={{
          value: searchQuery,
          onChange: onSearchQueryChange,
          placeholder: "Cari ID klaim, pesanan, pelanggan, atau alasan...",
        }}
      />

      <AdminDataTable
        columns={columns}
        rows={paginatedClaims}
        getRowId={(claim) => claim.id}
        loading={loading && claims.length === 0}
        onRowClick={(claim) => openDetail(claim.id)}
        empty={
          <AdminEmptyState
            icon={<ArrowUturnLeft className="w-6 h-6" />}
            title="Belum ada klaim retur"
            description={
              searchQuery.trim() || statusFilter !== "all"
                ? "Tidak ada klaim retur yang cocok dengan filter atau kata kunci pencarian saat ini."
                : "Klaim retur & refund pelanggan akan tampil di sini setelah diajukan."
            }
          />
        }
        footer={
          claims.length > 0 ? (
            <Table.Pagination
              count={claims.length}
              pageSize={PAGE_SIZE}
              pageIndex={safePageIndex}
              pageCount={pageCount}
              canPreviousPage={safePageIndex > 0}
              canNextPage={safePageIndex < pageCount - 1}
              previousPage={() => setPageIndex((p) => Math.max(0, p - 1))}
              nextPage={() =>
                setPageIndex((p) => Math.min(pageCount - 1, p + 1))
              }
            />
          ) : undefined
        }
      />
    </AdminPanel>
  )
}
