import { Table } from "@medusajs/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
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
  PencilSquare,
  Trash,
} from "../ui"
import {
  formatPromotionDiscount,
  getPromotionStatusMeta,
  getPromotionTypeLabel,
  PROMOTION_SEGMENT_OPTIONS,
  type PromotionRecord,
  type PromotionStatusSegment,
} from "./types"

export interface PromotionListPanelProps {
  promotions: PromotionRecord[]
  total: number
  offset: number
  limit: number
  loading: boolean
  segment: PromotionStatusSegment
  searchQuery: string
  onSearchChange: (q: string) => void
  onSegmentChange: (next: PromotionStatusSegment) => void
  onOffsetChange: (nextOffset: number) => void
  onEditPromotion: (promo: PromotionRecord) => void
  onDeletePromotion: (promo: PromotionRecord) => void
}

export function PromotionListPanel({
  promotions,
  total,
  offset,
  limit,
  loading,
  segment,
  searchQuery,
  onSearchChange,
  onSegmentChange,
  onOffsetChange,
  onEditPromotion,
  onDeletePromotion,
}: PromotionListPanelProps) {
  const columns: AdminDataColumn<PromotionRecord>[] = [
    {
      key: "code",
      header: "Kode Promo",
      render: (row) => (
        <div className="flex flex-col py-0.5 min-w-[160px]">
          <span className="text-sm font-semibold font-mono text-ui-fg-base">
            {row.code || "—"}
          </span>
          <span className="text-xs text-ui-fg-subtle">
            {getPromotionTypeLabel(row.type)}
          </span>
        </div>
      ),
    },
    {
      key: "discount",
      header: "Diskon",
      mono: true,
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-ui-fg-base whitespace-nowrap">
            {formatPromotionDiscount(row.application_method)}
          </span>
          <span className="text-xs text-ui-fg-subtle font-sans">
            {row.application_method?.type === "percentage" ? "Persentase" : "Nominal IDR"}
          </span>
        </div>
      ),
    },
    {
      key: "method",
      header: "Penerapan",
      render: (row) => (
        <AdminStatusBadge
          tone={row.is_automatic ? "info" : "neutral"}
          label={row.is_automatic ? "Otomatis" : "Kode Voucher"}
        />
      ),
    },
    {
      key: "campaign",
      header: "Kampanye",
      render: (row) =>
        row.campaign?.name ? (
          <div className="flex flex-col">
            <span className="text-sm text-ui-fg-base">{row.campaign.name}</span>
            {row.campaign.campaign_identifier ? (
              <span className="text-xs font-mono text-ui-fg-subtle">
                {row.campaign.campaign_identifier}
              </span>
            ) : null}
          </div>
        ) : (
          <span className="text-xs text-ui-fg-muted">Tanpa kampanye</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const meta = getPromotionStatusMeta(row.status)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => {
        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Edit Promo",
              icon: <PencilSquare className="w-4 h-4" />,
              onClick: () => onEditPromotion(row),
            },
          ],
        }
        const dangerGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Hapus Promo",
              icon: <Trash className="w-4 h-4" />,
              danger: true,
              onClick: () => onDeletePromotion(row),
            },
          ],
        }
        const advancedGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Buka Tampilan Lanjutan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              onClick: () => navigateAdmin("/app/promotions"),
            },
          ],
        }

        return (
          <div
            className="inline-flex items-center justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <AdminActionMenu
              ariaLabel={`Aksi untuk promo ${row.code ?? row.id}`}
              groups={[primaryGroup, dangerGroup, advancedGroup]}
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
          placeholder: "Cari kode promo atau nama kampanye...",
        }}
        filters={
          <AdminSegmentedControl<PromotionStatusSegment>
            label="Filter status promo"
            options={PROMOTION_SEGMENT_OPTIONS}
            value={segment}
            onChange={onSegmentChange}
          />
        }
      />

      <AdminDataTable
        columns={columns}
        rows={promotions}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) => onEditPromotion(row)}
        empty={
          <AdminEmptyState
            title="Belum ada promo sesuai filter"
            description="Ubah kata kunci pencarian atau filter status, atau buat promo baru."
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
                results: "promo",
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
