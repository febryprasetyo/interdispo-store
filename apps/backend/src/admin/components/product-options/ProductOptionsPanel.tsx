import { Table } from "@medusajs/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatRupiah } from "../../lib/format"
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
  CubeSolid,
  PencilSquare,
  Tag,
} from "../ui"
import {
  type AdminProduct,
  getProductPriceRange,
  type ProductStatusFilter,
} from "./types"

const STATUS_OPTIONS: AdminSegmentedOption<ProductStatusFilter>[] = [
  { value: "all", label: "Semua Status" },
  { value: "published", label: "Aktif" },
  { value: "draft", label: "Draf" },
]

export interface ProductOptionsPanelProps {
  rows: AdminProduct[]
  total: number
  pageSize: number
  pageIndex: number
  pageCount: number
  loading: boolean
  searchQuery: string
  statusFilter: ProductStatusFilter
  onSearchChange: (value: string) => void
  onStatusChange: (value: ProductStatusFilter) => void
  onPageChange: (nextPage: number) => void
  onManageOptions: (product: AdminProduct) => void
}

export function ProductOptionsPanel({
  rows,
  total,
  pageSize,
  pageIndex,
  pageCount,
  loading,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusChange,
  onPageChange,
  onManageOptions,
}: ProductOptionsPanelProps) {
  const columns: AdminDataColumn<AdminProduct>[] = [
    {
      key: "title",
      header: "Produk Medis & NIE",
      render: (product) => {
        const nie =
          typeof product.metadata?.nie_akd_akl === "string"
            ? product.metadata.nie_akd_akl
            : null
        const kemasan =
          typeof product.metadata?.kemasan_unit === "string"
            ? product.metadata.kemasan_unit
            : null

        return (
          <div className="flex flex-col gap-1 py-1">
            <span
              className="text-sm font-semibold"
              style={{ color: "var(--id-heading)" }}
            >
              {product.title}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {nie ? (
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--id-teal-soft, rgba(4, 137, 135, 0.12))",
                    color: "var(--id-teal)",
                  }}
                >
                  {nie}
                </span>
              ) : null}
              {kemasan ? (
                <span className="text-xs" style={{ color: "var(--id-text-muted)" }}>
                  {kemasan}
                </span>
              ) : null}
            </div>
          </div>
        )
      },
    },
    {
      key: "options",
      header: "Opsi Kemasan / Ukuran",
      render: (product) => {
        const options = product.options ?? []
        if (options.length === 0) {
          return (
            <span className="text-xs" style={{ color: "var(--id-text-muted)" }}>
              Standar
            </span>
          )
        }
        return (
          <div className="flex flex-wrap gap-1.5 py-1">
            {options.map((opt) => (
              <span
                key={opt.id}
                className="rounded px-2 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  border: "1px solid var(--id-border)",
                  color: "var(--id-text)",
                }}
              >
                {opt.title}
                {opt.values && opt.values.length > 0 ? ` (${opt.values.length})` : ""}
              </span>
            ))}
          </div>
        )
      },
    },
    {
      key: "variants",
      header: "Varian & SKU",
      render: (product) => {
        const variants = product.variants ?? []
        if (variants.length === 0) {
          return (
            <span className="text-xs" style={{ color: "var(--id-text-muted)" }}>
              Belum ada varian
            </span>
          )
        }
        return (
          <div className="flex flex-col gap-0.5 py-1">
            {variants.slice(0, 3).map((v) => (
              <div key={v.id} className="flex items-center gap-2 text-xs">
                <span
                  className="font-mono font-semibold"
                  style={{ color: "var(--id-text)" }}
                >
                  {v.sku || "TANPA-SKU"}
                </span>
                <span style={{ color: "var(--id-text-muted)" }}>
                  {v.title || "Default"}
                </span>
              </div>
            ))}
            {variants.length > 3 ? (
              <span
                className="text-[11px] font-semibold"
                style={{ color: "var(--id-primary)" }}
              >
                +{variants.length - 3} varian lainnya
              </span>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "price_range",
      header: "Rentang Harga (Rp)",
      mono: true,
      render: (product) => {
        const { minPrice, maxPrice } = getProductPriceRange(product)
        if (minPrice === null) {
          return (
            <span className="font-sans text-xs" style={{ color: "var(--id-text-muted)" }}>
              Belum diatur
            </span>
          )
        }
        return (
          <span className="font-mono text-xs font-semibold" style={{ color: "var(--id-text)" }}>
            {minPrice === maxPrice
              ? formatRupiah(minPrice)
              : `${formatRupiah(minPrice)} - ${formatRupiah(maxPrice!)}`}
          </span>
        )
      },
    },
    {
      key: "status",
      header: "Status",
      render: (product) => {
        const isPublished = (product.status || "").toLowerCase() === "published"
        return (
          <AdminStatusBadge
            tone={isPublished ? "success" : "warning"}
            label={isPublished ? "Aktif" : "Draf"}
          />
        )
      },
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      width: 72,
      render: (product) => {
        const groups: AdminActionMenuGroup[] = [
          {
            actions: [
              {
                label: "Kelola Opsi & Nilai",
                icon: <Tag className="h-4 w-4" />,
                onClick: () => onManageOptions(product),
              },
              {
                label: "Edit Produk",
                icon: <PencilSquare className="h-4 w-4" />,
                onClick: () =>
                  navigateAdmin(`/app/catalog-products/${encodeURIComponent(product.id)}`),
              },
            ],
          },
          {
            actions: [
              {
                label: "Buka Tampilan Lanjutan",
                icon: <ArrowUpRightOnBox className="h-4 w-4" />,
                onClick: () =>
                  navigateAdmin(`/app/products/${encodeURIComponent(product.id)}`),
              },
            ],
          },
        ]

        return (
          <div className="flex justify-end">
            <AdminActionMenu
              groups={groups}
              ariaLabel={`Aksi untuk ${product.title}`}
            />
          </div>
        )
      },
    },
  ]

  const hasPrev = pageIndex > 0
  const hasNext = pageIndex + 1 < pageCount

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari produk, SKU, NIE AKD/AKL, opsi...",
        }}
        filters={
          <AdminSegmentedControl
            label="Filter status produk"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={onStatusChange}
          />
        }
      />

      <AdminDataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={onManageOptions}
        empty={
          <AdminEmptyState
            icon={<CubeSolid className="h-6 w-6" />}
            title="Tidak ada produk yang cocok"
            description="Ubah kata kunci pencarian atau pilih status produk lainnya untuk menampilkan daftar varian dan opsi."
          />
        }
        footer={
          total > 0 ? (
            <Table.Pagination
              className="px-0 py-0"
              count={total}
              pageSize={pageSize}
              pageIndex={pageIndex}
              pageCount={pageCount}
              canPreviousPage={hasPrev && !loading}
              canNextPage={hasNext && !loading}
              previousPage={() => onPageChange(Math.max(0, pageIndex - 1))}
              nextPage={() => onPageChange(Math.min(pageCount - 1, pageIndex + 1))}
              translations={{
                of: "dari",
                results: "produk",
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
