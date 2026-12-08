import { Button } from "@medusajs/ui"
import type {
  AdminCustomerGroupRef,
  AdminCustomerListItem,
  AdminCustomerSegmentFilter,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  AdminStatusBadge,
  ArrowUpRightOnBox,
} from "../ui"
import {
  buildWhatsAppUrl,
  CUSTOMER_SEGMENT_OPTIONS,
  formatPhoneDisplay,
  getAccountStatusBadge,
  getSegmentBadge,
} from "./helpers"

export interface CustomerListPanelProps {
  customers: AdminCustomerListItem[]
  groups: AdminCustomerGroupRef[]
  total: number
  offset: number
  limit: number
  loading: boolean
  segment: AdminCustomerSegmentFilter
  groupId: string
  searchQuery: string
  onSearchChange: (q: string) => void
  onSegmentChange: (next: AdminCustomerSegmentFilter) => void
  onGroupChange: (groupId: string) => void
  onOffsetChange: (nextOffset: number) => void
}

/**
 * Filterable customer list table panel with segment toggle, group filter, and pagination.
 */
export function CustomerListPanel({
  customers,
  groups,
  total,
  offset,
  limit,
  loading,
  segment,
  groupId,
  searchQuery,
  onSearchChange,
  onSegmentChange,
  onGroupChange,
  onOffsetChange,
}: CustomerListPanelProps) {
  const columns: AdminDataColumn<AdminCustomerListItem>[] = [
    {
      key: "full_name",
      header: "Pelanggan",
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-semibold text-ui-fg-base">{row.full_name}</span>
          <span className="text-xs text-ui-fg-subtle">{row.email || row.id}</span>
        </div>
      ),
    },
    {
      key: "phone",
      header: "WhatsApp",
      render: (row) => {
        const waUrl = buildWhatsAppUrl(row.whatsapp_e164)
        return (
          <div className="flex items-center gap-2">
            <span className="text-xs text-ui-fg-base">
              {formatPhoneDisplay(row.phone, row.whatsapp_e164)}
            </span>
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs font-medium text-ui-fg-interactive hover:underline"
              >
                Chat WA
                <ArrowUpRightOnBox className="w-3 h-3" />
              </a>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "has_account",
      header: "Segmen",
      render: (row) => {
        const meta = getSegmentBadge(row.has_account)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "account_status",
      header: "Status",
      render: (row) => {
        const meta = getAccountStatusBadge(row.account_status)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "groups",
      header: "Grup",
      render: (row) =>
        row.groups.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {row.groups.map((g) => (
              <AdminStatusBadge key={g.id} tone="neutral" label={g.name} />
            ))}
          </div>
        ) : (
          <span className="text-xs text-ui-fg-muted">—</span>
        ),
    },
    {
      key: "orders_count",
      header: "Pesanan",
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-xs font-medium text-ui-fg-base">
            {row.orders_count} transaksi
          </span>
          <span className="text-xs text-ui-fg-muted">{row.paid_orders_count} lunas</span>
        </div>
      ),
    },
    {
      key: "total_spent",
      header: "Total Belanja",
      align: "right",
      render: (row) => (
        <span className="font-semibold text-ui-fg-base">{formatRupiah(row.total_spent)}</span>
      ),
    },
    {
      key: "last_order_at",
      header: "Pesanan Terakhir",
      render: (row) => (
        <span className="text-xs text-ui-fg-subtle">{formatDateTimeId(row.last_order_at)}</span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => (
        <Button
          variant="secondary"
          size="small"
          onClick={(e) => {
            e.stopPropagation()
            navigateAdmin(`/app/interdispo-customers/${encodeURIComponent(row.id)}`)
          }}
        >
          Detail
        </Button>
      ),
    },
  ]

  const hasPrev = offset > 0
  const hasNext = offset + limit < total

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari nama, email, atau nomor WA...",
        }}
        filters={
          <>
            <AdminSegmentedControl
              label="Filter segmen pelanggan"
              options={CUSTOMER_SEGMENT_OPTIONS}
              value={segment}
              onChange={onSegmentChange}
            />
            <select
              aria-label="Filter grup pelanggan"
              value={groupId}
              onChange={(e) => onGroupChange(e.target.value)}
              className="h-8 rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 text-xs text-ui-fg-base focus:border-ui-border-interactive focus:outline-none"
            >
              <option value="all">Semua Grup</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </>
        }
      />

      <AdminDataTable
        columns={columns}
        rows={customers}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) =>
          navigateAdmin(`/app/interdispo-customers/${encodeURIComponent(row.id)}`)
        }
        empty={
          <AdminEmptyState
            title="Belum ada pelanggan sesuai filter"
            description="Ubah kata kunci pencarian, segmen, atau filter grup pelanggan untuk melihat data lainnya."
          />
        }
        footer={
          total > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ui-fg-subtle">
              <span>
                Menampilkan {offset + 1}–{Math.min(offset + customers.length, total)} dari {total}{" "}
                pelanggan
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="small"
                  disabled={!hasPrev || loading}
                  onClick={() => onOffsetChange(Math.max(0, offset - limit))}
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="secondary"
                  size="small"
                  disabled={!hasNext || loading}
                  onClick={() => onOffsetChange(offset + limit)}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          ) : null
        }
      />
    </AdminPanel>
  )
}
