import { Button, Table } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import {
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminStatusBadge,
  ImageFallbackIcon,
  ToggleSwitch,
} from "../ui"
import {
  type CategoryProductItem,
  formatCategoryCount,
  getProductStatusMeta,
  type ProductCategoryRecord,
  slugifyHandle,
  type UpdateCategoryInput,
} from "./types"

const FIELD_STYLE = {
  backgroundColor: "var(--id-surface)",
  border: "1px solid var(--id-border)",
  color: "var(--id-text)",
}

export interface CategoryProductsPanelProps {
  products: CategoryProductItem[]
  total: number
  offset: number
  limit: number
  loading: boolean
  searchQuery: string
  onSearchChange: (q: string) => void
  onOffsetChange: (nextOffset: number) => void
}

export function CategoryProductsPanel({
  products,
  total,
  offset,
  limit,
  loading,
  searchQuery,
  onSearchChange,
  onOffsetChange,
}: CategoryProductsPanelProps) {
  const columns: AdminDataColumn<CategoryProductItem>[] = [
    {
      key: "title",
      header: "Produk",
      render: (row) => (
        <div className="flex items-center gap-3 py-0.5 min-w-[220px]">
          {row.thumbnail ? (
            <img
              src={row.thumbnail}
              alt={row.title}
              className="w-9 h-9 rounded-md object-cover shrink-0 border border-ui-border-base"
            />
          ) : (
            <div className="w-9 h-9 rounded-md flex items-center justify-center shrink-0 bg-ui-bg-subtle border border-ui-border-base text-ui-fg-muted">
              <ImageFallbackIcon className="w-4 h-4" />
            </div>
          )}
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-ui-fg-base truncate max-w-[300px]">
              {row.title}
            </span>
            {row.handle ? (
              <span className="text-xs font-mono text-ui-fg-subtle truncate max-w-[300px]">
                /{row.handle}
              </span>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const meta = getProductStatusMeta(row.status)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "variants",
      header: "Varian",
      align: "right",
      mono: true,
      render: (row) => (
        <span className="text-ui-fg-subtle whitespace-nowrap">
          {formatCategoryCount(Array.isArray(row.variants) ? row.variants.length : 0)}
        </span>
      ),
    },
  ]

  const hasPrev = offset > 0
  const hasNext = offset + limit < total
  const pageIndex = Math.floor(offset / limit)
  const pageCount = Math.max(1, Math.ceil(total / limit))

  return (
    <AdminPanel
      title="Daftar Produk dalam Kategori"
      description="Klik baris produk untuk membuka detail produk medis di katalog."
      padding="flush"
    >
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari nama produk dalam kategori ini...",
        }}
      />

      <AdminDataTable
        columns={columns}
        rows={products}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) =>
          navigateAdmin(`/app/catalog-products/${encodeURIComponent(row.id)}`)
        }
        empty={
          <AdminEmptyState
            title="Belum ada produk di kategori ini"
            description="Tambahkan produk ke kategori ini melalui halaman edit produk di katalog."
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

export interface CategoryInfoFormPanelProps {
  category: ProductCategoryRecord
  saving: boolean
  onSave: (payload: UpdateCategoryInput) => Promise<void>
}

export function CategoryInfoFormPanel({
  category,
  saving,
  onSave,
}: CategoryInfoFormPanelProps) {
  const [name, setName] = useState(category.name)
  const [handle, setHandle] = useState(category.handle)
  const [description, setDescription] = useState(category.description ?? "")
  const [isActive, setIsActive] = useState(category.is_active !== false)
  const [isInternal, setIsInternal] = useState(Boolean(category.is_internal))
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    setName(category.name)
    setHandle(category.handle)
    setDescription(category.description ?? "")
    setIsActive(category.is_active !== false)
    setIsInternal(Boolean(category.is_internal))
    setValidationError(null)
  }, [category])

  const dirty =
    name.trim() !== category.name ||
    handle.trim() !== category.handle ||
    description.trim() !== (category.description ?? "") ||
    isActive !== (category.is_active !== false) ||
    isInternal !== Boolean(category.is_internal)

  const handleSubmit = async () => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      setValidationError("Nama kategori wajib diisi.")
      return
    }
    setValidationError(null)
    await onSave({
      name: trimmedName,
      handle: slugifyHandle(handle.trim() || trimmedName) || category.handle,
      description: description.trim(),
      is_active: isActive,
      is_internal: isInternal,
    })
  }

  const children = Array.isArray(category.category_children)
    ? category.category_children
    : []

  return (
    <AdminPanel
      title="Informasi Kategori"
      description="Ubah nama, handle URL, deskripsi, status aktif, serta visibilitas kategori."
    >
      <div className="flex flex-col gap-4">
        {validationError ? (
          <p className="text-xs font-medium text-ui-fg-error">{validationError}</p>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Nama Kategori *</span>
          <input
            type="text"
            value={name}
            disabled={saving}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm"
            style={FIELD_STYLE}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Handle</span>
          <input
            type="text"
            value={handle}
            disabled={saving}
            onChange={(e) => setHandle(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm font-mono"
            style={FIELD_STYLE}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Deskripsi</span>
          <textarea
            rows={3}
            value={description}
            disabled={saving}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm"
            style={FIELD_STYLE}
          />
        </label>

        <ToggleSwitch
          checked={isActive}
          disabled={saving}
          onChange={setIsActive}
          label="Status Aktif"
          description="Tampilkan kategori ini pada pilihan katalog."
        />

        <ToggleSwitch
          checked={isInternal}
          disabled={saving}
          onChange={setIsInternal}
          label="Visibilitas Internal"
          description="Sembunyikan dari etalase storefront publik."
        />

        {category.parent_category ? (
          <div className="flex items-center justify-between rounded-lg border border-ui-border-base bg-ui-bg-subtle px-3 py-2 text-xs">
            <span className="text-ui-fg-subtle">Kategori Induk</span>
            <button
              type="button"
              onClick={() =>
                navigateAdmin(
                  `/app/interdispo-categories/${encodeURIComponent(category.parent_category!.id)}`
                )
              }
              className="font-semibold text-[var(--id-primary)] hover:underline cursor-pointer"
            >
              {category.parent_category.name}
            </button>
          </div>
        ) : null}

        {children.length > 0 ? (
          <div className="flex flex-col gap-1.5 rounded-lg border border-ui-border-base bg-ui-bg-subtle px-3 py-2.5">
            <span className="text-xs font-semibold text-ui-fg-subtle">
              Sub-Kategori ({children.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {children.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() =>
                    navigateAdmin(
                      `/app/interdispo-categories/${encodeURIComponent(child.id)}`
                    )
                  }
                  className="rounded-md border border-ui-border-base bg-ui-bg-base px-2.5 py-1 text-xs font-medium text-ui-fg-base hover:bg-ui-bg-base-hover cursor-pointer"
                >
                  {child.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="pt-1">
          <Button
            variant="primary"
            size="small"
            disabled={!dirty || saving}
            isLoading={saving}
            onClick={() => void handleSubmit()}
          >
            Simpan Informasi
          </Button>
        </div>
      </div>
    </AdminPanel>
  )
}
