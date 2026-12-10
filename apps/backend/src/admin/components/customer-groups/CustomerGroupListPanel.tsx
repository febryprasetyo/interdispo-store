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
  AdminStatusBadge,
  ArrowUpRightOnBox,
  Eye,
  PencilSquare,
  Plus,
  Trash,
  Users,
} from "../ui"
import {
  getGroupDescription,
  getGroupMemberCount,
  type CustomerGroupRecord,
} from "./types"

export interface CustomerGroupListPanelProps {
  groups: CustomerGroupRecord[]
  total: number
  offset: number
  limit: number
  loading: boolean
  searchQuery: string
  onSearchChange: (q: string) => void
  onOffsetChange: (nextOffset: number) => void
  onCreateGroup: () => void
  onEditGroup: (group: CustomerGroupRecord) => void
  onDeleteGroup: (group: CustomerGroupRecord) => void
}

export function CustomerGroupListPanel({
  groups,
  total,
  offset,
  limit,
  loading,
  searchQuery,
  onSearchChange,
  onOffsetChange,
  onCreateGroup,
  onEditGroup,
  onDeleteGroup,
}: CustomerGroupListPanelProps) {
  const columns: AdminDataColumn<CustomerGroupRecord>[] = [
    {
      key: "name",
      header: "Nama Grup",
      render: (row) => {
        const desc = getGroupDescription(row)
        return (
          <div className="flex flex-col">
            <span className="font-semibold text-ui-fg-base">{row.name}</span>
            <span className="text-xs text-ui-fg-subtle line-clamp-1">
              {desc || row.id}
            </span>
          </div>
        )
      },
    },
    {
      key: "customers",
      header: "Anggota",
      render: (row) => {
        const count = getGroupMemberCount(row)
        return (
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-ui-fg-base tabular-nums">
              {count} pelanggan
            </span>
            <AdminStatusBadge
              tone={count > 0 ? "success" : "neutral"}
              label={count > 0 ? "Beranggota" : "Kosong"}
            />
          </div>
        )
      },
    },
    {
      key: "created_at",
      header: "Dibuat",
      render: (row) => (
        <span className="text-xs text-ui-fg-subtle">
          {formatDateTimeId(row.created_at ?? null)}
        </span>
      ),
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
      width: 120,
      align: "right",
      render: (row) => {
        const detailPath = `/app/interdispo-customer-groups/${encodeURIComponent(row.id)}`
        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Kelola Anggota",
              icon: <Users className="w-4 h-4" />,
              onClick: () => navigateAdmin(detailPath),
            },
            {
              label: "Edit Grup",
              icon: <PencilSquare className="w-4 h-4" />,
              onClick: () => onEditGroup(row),
            },
            {
              label: "Buka Tampilan Lanjutan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              onClick: () => navigateAdmin("/app/customer-groups"),
            },
          ],
        }
        const dangerGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Hapus Grup",
              icon: <Trash className="w-4 h-4" />,
              danger: true,
              onClick: () => onDeleteGroup(row),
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
              ariaLabel={`Aksi untuk grup ${row.name}`}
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

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari nama grup pelanggan...",
        }}
        actions={
          <Button variant="secondary" size="small" onClick={onCreateGroup}>
            <Plus className="w-4 h-4" />
            Buat Grup
          </Button>
        }
      />

      <AdminDataTable
        columns={columns}
        rows={groups}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) =>
          navigateAdmin(`/app/interdispo-customer-groups/${encodeURIComponent(row.id)}`)
        }
        empty={
          <AdminEmptyState
            icon={<Users className="w-5 h-5" />}
            title={
              searchQuery.trim()
                ? "Tidak ada grup pelanggan yang cocok"
                : "Belum ada grup pelanggan"
            }
            description={
              searchQuery.trim()
                ? "Coba ubah kata kunci pencarian untuk menemukan grup pelanggan."
                : "Buat grup pelanggan untuk mengelompokkan rumah sakit, klinik, apotek, atau segmen harga khusus."
            }
            action={
              !searchQuery.trim() ? (
                <Button variant="primary" size="small" onClick={onCreateGroup}>
                  <Plus className="w-4 h-4" />
                  Buat Grup Pertama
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
                results: "grup",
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
