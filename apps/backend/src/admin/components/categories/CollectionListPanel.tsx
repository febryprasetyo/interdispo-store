import { Table } from "@medusajs/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateId } from "../../lib/format"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  ArrowUpRightOnBox,
  PencilSquare,
  Trash,
} from "../ui"
import { formatCategoryCount, type ProductCollectionRecord } from "./types"

export interface CollectionListPanelProps {
  collections: ProductCollectionRecord[]
  total: number
  offset: number
  limit: number
  loading: boolean
  searchQuery: string
  onSearchChange: (q: string) => void
  onOffsetChange: (nextOffset: number) => void
  onEditCollection: (collection: ProductCollectionRecord) => void
  onDeleteCollection: (collection: ProductCollectionRecord) => void
}

export function CollectionListPanel({
  collections,
  total,
  offset,
  limit,
  loading,
  searchQuery,
  onSearchChange,
  onOffsetChange,
  onEditCollection,
  onDeleteCollection,
}: CollectionListPanelProps) {
  const columns: AdminDataColumn<ProductCollectionRecord>[] = [
    {
      key: "title",
      header: "Nama Koleksi",
      render: (row) => (
        <div className="flex flex-col py-0.5 min-w-[200px]">
          <span className="text-sm font-semibold text-ui-fg-base">{row.title}</span>
        </div>
      ),
    },
    {
      key: "handle",
      header: "Handle",
      mono: true,
      render: (row) => (
        <span className="text-xs text-ui-fg-subtle">/{row.handle}</span>
      ),
    },
    {
      key: "products_count",
      header: "Jumlah Produk",
      align: "right",
      mono: true,
      render: (row) => (
        <span className="font-medium text-ui-fg-base whitespace-nowrap">
          {formatCategoryCount(Array.isArray(row.products) ? row.products.length : 0)}
        </span>
      ),
    },
    {
      key: "created_at",
      header: "Dibuat",
      render: (row) => (
        <span className="text-xs text-ui-fg-subtle whitespace-nowrap">
          {formatDateId(row.created_at)}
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
              label: "Edit Koleksi",
              icon: <PencilSquare className="w-4 h-4" />,
              onClick: () => onEditCollection(row),
            },
          ],
        }

        const dangerGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Hapus Koleksi",
              icon: <Trash className="w-4 h-4" />,
              danger: true,
              onClick: () => onDeleteCollection(row),
            },
          ],
        }

        const advancedGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Buka Tampilan Lanjutan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              onClick: () => navigateAdmin("/app/collections"),
            },
          ],
        }

        return (
          <div
            className="inline-flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <AdminActionMenu
              ariaLabel={`Aksi untuk koleksi ${row.title}`}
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
          placeholder: "Cari nama koleksi atau handle...",
        }}
      />

      <AdminDataTable
        columns={columns}
        rows={collections}
        getRowId={(row) => row.id}
        loading={loading}
        empty={
          <AdminEmptyState
            title="Belum ada koleksi produk"
            description="Buat koleksi untuk mengelompokkan produk medis berdasarkan promo, musim, atau kebutuhan klinis."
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
                results: "koleksi",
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
