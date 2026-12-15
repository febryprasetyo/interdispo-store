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
  AdminStatusBadge,
  ArrowUpRightOnBox,
  PencilSquare,
  Trash,
} from "../ui"
import {
  type CampaignRecord,
  formatCampaignBudget,
  formatCampaignPeriod,
  formatPromoCount,
  getCampaignPeriodStatus,
} from "./types"

export interface CampaignListPanelProps {
  campaigns: CampaignRecord[]
  promotionCountByCampaign: Record<string, number>
  total: number
  offset: number
  limit: number
  loading: boolean
  searchQuery: string
  onSearchChange: (q: string) => void
  onOffsetChange: (nextOffset: number) => void
  onEditCampaign: (campaign: CampaignRecord) => void
  onDeleteCampaign: (campaign: CampaignRecord) => void
}

export function CampaignListPanel({
  campaigns,
  promotionCountByCampaign,
  total,
  offset,
  limit,
  loading,
  searchQuery,
  onSearchChange,
  onOffsetChange,
  onEditCampaign,
  onDeleteCampaign,
}: CampaignListPanelProps) {
  const columns: AdminDataColumn<CampaignRecord>[] = [
    {
      key: "name",
      header: "Nama Kampanye",
      render: (row) => (
        <div className="flex flex-col py-0.5 min-w-[200px]">
          <span className="text-sm font-semibold text-ui-fg-base">{row.name}</span>
          <span className="text-xs font-mono text-ui-fg-subtle">
            {row.campaign_identifier}
          </span>
        </div>
      ),
    },
    {
      key: "period",
      header: "Periode",
      render: (row) => (
        <span className="text-sm text-ui-fg-base whitespace-nowrap">
          {formatCampaignPeriod(row)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const meta = getCampaignPeriodStatus(row)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "budget",
      header: "Budget Terpakai / Batas",
      mono: true,
      render: (row) => (
        <span className="text-sm text-ui-fg-base whitespace-nowrap">
          {formatCampaignBudget(row.budget)}
        </span>
      ),
    },
    {
      key: "promo_count",
      header: "Jumlah Promo",
      align: "right",
      mono: true,
      render: (row) => (
        <span className="font-medium text-ui-fg-base whitespace-nowrap">
          {formatPromoCount(promotionCountByCampaign[row.id] ?? 0)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => {
        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Edit Kampanye",
              icon: <PencilSquare className="w-4 h-4" />,
              onClick: () => onEditCampaign(row),
            },
          ],
        }
        const dangerGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Hapus Kampanye",
              icon: <Trash className="w-4 h-4" />,
              danger: true,
              onClick: () => onDeleteCampaign(row),
            },
          ],
        }
        const advancedGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Buka Tampilan Lanjutan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              onClick: () => navigateAdmin("/app/campaigns"),
            },
          ],
        }

        return (
          <div
            className="inline-flex items-center justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <AdminActionMenu
              ariaLabel={`Aksi untuk kampanye ${row.name}`}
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
          placeholder: "Cari nama kampanye atau identifier...",
        }}
      />

      <AdminDataTable
        columns={columns}
        rows={campaigns}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) => onEditCampaign(row)}
        empty={
          <AdminEmptyState
            title="Belum ada kampanye sesuai pencarian"
            description="Buat kampanye baru untuk mengelompokkan promo dan mengatur batas budget."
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
                results: "kampanye",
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
