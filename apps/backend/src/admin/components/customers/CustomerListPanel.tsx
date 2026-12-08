import { Copy, Table } from "@medusajs/ui"
import type {
  AdminCustomerGroupRef,
  AdminCustomerListItem,
  AdminCustomerSegmentFilter,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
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
  ChatBubbleLeftRight,
  Eye,
  Key,
  LockClosedSolid,
  LockOpenSolid,
  MedusaSelect,
  PencilSquare,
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
  onEditCustomer: (customer: AdminCustomerListItem) => void
  onToggleStatus: (customer: AdminCustomerListItem) => void
  onResetPassword: (customer: AdminCustomerListItem) => void
}

/**
 * Filterable customer list table panel with Medusa Select, Table.Pagination, and overflow ActionMenu.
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
  onEditCustomer,
  onToggleStatus,
  onResetPassword,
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
        const copyTarget = row.whatsapp_e164 || row.phone || ""
        return (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-ui-fg-base">
              {formatPhoneDisplay(row.phone, row.whatsapp_e164)}
            </span>
            {copyTarget ? (
              <span onClick={(e) => e.stopPropagation()}>
                <Copy content={copyTarget} variant="mini" />
              </span>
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
      header: "",
      width: 48,
      align: "right",
      render: (row) => {
        const waUrl = buildWhatsAppUrl(row.whatsapp_e164)
        const isSuspended = row.account_status === "suspended"
        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Lihat Detail",
              icon: <Eye className="w-4 h-4" />,
              onClick: () =>
                navigateAdmin(`/app/interdispo-customers/${encodeURIComponent(row.id)}`),
            },
            {
              label: "Edit Profil & Grup",
              icon: <PencilSquare className="w-4 h-4" />,
              onClick: () => onEditCustomer(row),
            },
            ...(waUrl
              ? [
                  {
                    label: "Chat WhatsApp",
                    icon: <ChatBubbleLeftRight className="w-4 h-4" />,
                    href: waUrl,
                    external: true,
                  },
                ]
              : []),
          ],
        }
        const securityGroup: AdminActionMenuGroup = {
          actions: [
            ...(row.has_account && !isSuspended
              ? [
                  {
                    label: "Kirim Reset Sandi",
                    icon: <Key className="w-4 h-4" />,
                    onClick: () => onResetPassword(row),
                  },
                ]
              : []),
            {
              label: isSuspended ? "Aktifkan Akun" : "Nonaktifkan Akun",
              icon: isSuspended ? (
                <LockOpenSolid className="w-4 h-4" />
              ) : (
                <LockClosedSolid className="w-4 h-4" />
              ),
              danger: !isSuspended,
              onClick: () => onToggleStatus(row),
            },
          ],
        }

        return (
          <AdminActionMenu
            ariaLabel={`Aksi untuk ${row.full_name}`}
            groups={[primaryGroup, securityGroup]}
          />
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
            <div className="w-44">
              <MedusaSelect size="small" value={groupId} onValueChange={onGroupChange}>
                <MedusaSelect.Trigger aria-label="Filter grup pelanggan">
                  <MedusaSelect.Value placeholder="Semua Grup" />
                </MedusaSelect.Trigger>
                <MedusaSelect.Content>
                  <MedusaSelect.Item value="all">Semua Grup</MedusaSelect.Item>
                  {groups.map((g) => (
                    <MedusaSelect.Item key={g.id} value={g.id}>
                      {g.name}
                    </MedusaSelect.Item>
                  ))}
                </MedusaSelect.Content>
              </MedusaSelect>
            </div>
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
                results: "pelanggan",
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
