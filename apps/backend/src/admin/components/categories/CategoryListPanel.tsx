import { Button, Table } from "@medusajs/ui"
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
  Eye,
  PencilSquare,
  Trash,
} from "../ui"
import {
  CATEGORY_SEGMENT_OPTIONS,
  type CategoryStatusSegment,
  formatCategoryCount,
  getCategoryStatusMeta,
  getCategoryVisibilityMeta,
  type ProductCategoryRecord,
} from "./types"

export interface CategoryListPanelProps {
  categories: ProductCategoryRecord[]
  total: number
  offset: number
  limit: number
  loading: boolean
  segment: CategoryStatusSegment
  searchQuery: string
  onSearchChange: (q: string) => void
  onSegmentChange: (next: CategoryStatusSegment) => void
  onOffsetChange: (nextOffset: number) => void
  onEditCategory: (category: ProductCategoryRecord) => void
  onDeleteCategory: (category: ProductCategoryRecord) => void
}

export function CategoryListPanel({
  categories,
  total,
  offset,
  limit,
  loading,
  segment,
  searchQuery,
  onSearchChange,
  onSegmentChange,
  onOffsetChange,
  onEditCategory,
  onDeleteCategory,
}: CategoryListPanelProps) {
  const columns: AdminDataColumn<ProductCategoryRecord>[] = [
    {
      key: "name",
      header: "Nama Kategori",
      render: (row) => (
        <div className="flex flex-col py-0.5 min-w-[200px]">
          <span className="text-sm font-semibold text-ui-fg-base">{row.name}</span>
          <div className="flex items-center gap-2 text-xs text-ui-fg-subtle">
            <span className="font-mono">/{row.handle}</span>
            {row.parent_category?.name ? (
              <span className="text-ui-fg-muted">Induk: {row.parent_category.name}</span>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const meta = getCategoryStatusMeta(row)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "visibility",
      header: "Visibilitas",
      render: (row) => {
        const meta = getCategoryVisibilityMeta(row)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "products_count",
      header: "Produk",
      align: "right",
      mono: true,
      render: (row) => (
        <span className="font-medium text-ui-fg-base whitespace-nowrap">
          {formatCategoryCount(Array.isArray(row.products) ? row.products.length : 0)}
        </span>
      ),
    },
    {
      key: "children_count",
      header: "Sub-Kategori",
      align: "right",
      mono: true,
      render: (row) => (
        <span className="text-ui-fg-subtle whitespace-nowrap">
          {formatCategoryCount(
            Array.isArray(row.category_children) ? row.category_children.length : 0
          )}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => {
        const detailHref = `/app/interdispo-categories/${encodeURIComponent(row.id)}`
        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Lihat Detail",
              icon: <Eye className="w-4 h-4" />,
              onClick: () => navigateAdmin(detailHref),
            },
            {
              label: "Edit Kategori",
              icon: <PencilSquare className="w-4 h-4" />,
              onClick: () => onEditCategory(row),
            },
          ],
        }

        const dangerGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Hapus Kategori",
              icon: <Trash className="w-4 h-4" />,
              danger: true,
              onClick: () => onDeleteCategory(row),
            },
          ],
        }

        const advancedGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Buka Tampilan Lanjutan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              onClick: () => navigateAdmin("/app/categories"),
            },
          ],
        }

        return (
          <div
            className="inline-flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="secondary"
              size="small"
              onClick={() => navigateAdmin(detailHref)}
            >
              <Eye className="w-3.5 h-3.5" />
              Detail
            </Button>
            <AdminActionMenu
              ariaLabel={`Aksi untuk kategori ${row.name}`}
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
          placeholder: "Cari nama kategori, handle, atau induk...",
        }}
        filters={
          <AdminSegmentedControl<CategoryStatusSegment>
            label="Filter status kategori produk"
            options={CATEGORY_SEGMENT_OPTIONS}
            value={segment}
            onChange={onSegmentChange}
          />
        }
      />

      <AdminDataTable
        columns={columns}
        rows={categories}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) =>
          navigateAdmin(`/app/interdispo-categories/${encodeURIComponent(row.id)}`)
        }
        empty={
          <AdminEmptyState
            title="Belum ada kategori sesuai filter"
            description="Ubah kata kunci pencarian atau filter status, atau buat kategori produk baru."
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
                results: "kategori",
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
