import { Button, Table } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatRupiah } from "../../lib/format"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  ImageFallbackIcon,
  PencilSquare,
  Trash,
} from "../ui"
import type { ProductListItem } from "./types"

const PAGE_SIZE = 20

function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (!trimmed) return null
  if (trimmed.startsWith("/images/") && typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:3000${trimmed}`
  }
  return trimmed
}

function getProductThumbnail(product: ProductListItem): string | null {
  if (product.thumbnail && product.thumbnail.trim()) {
    return resolveImageUrl(product.thumbnail)
  }
  if (product.images && product.images.length > 0 && product.images[0]?.url) {
    return resolveImageUrl(product.images[0].url)
  }
  const metaImg = product.metadata?.image_url
  if (typeof metaImg === "string" && metaImg.trim()) {
    return resolveImageUrl(metaImg)
  }
  return null
}

function getProductPriceLabel(product: ProductListItem): string {
  const prices: number[] = []
  for (const variant of product.variants || []) {
    const idr = (variant.prices || []).find(
      (pr) => pr.currency_code?.toLowerCase() === "idr"
    )
    if (idr && typeof idr.amount === "number") {
      prices.push(idr.amount)
    } else if (
      variant.prices?.[0] &&
      typeof variant.prices[0].amount === "number"
    ) {
      prices.push(variant.prices[0].amount)
    } else if (variant.metadata && typeof variant.metadata.price === "number") {
      prices.push(variant.metadata.price)
    }
  }
  if (prices.length === 0) return "—"
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  return min === max
    ? formatRupiah(min)
    : `${formatRupiah(min)} – ${formatRupiah(max)}`
}

function getPrimarySku(product: ProductListItem): string {
  const firstSku = (product.variants || []).find(
    (v) => v.sku && v.sku.trim()
  )?.sku
  return firstSku ? firstSku.trim() : "—"
}

function getCategoryNames(product: ProductListItem): string[] {
  const names = (product.categories || [])
    .map((c) => c.name?.trim())
    .filter((name): name is string => Boolean(name))
  if (names.length > 0) return names
  const metaCat = product.metadata?.category_name
  if (typeof metaCat === "string" && metaCat.trim()) return [metaCat.trim()]
  return []
}

export interface ProductListTableProps {
  products: ProductListItem[]
  totalCount: number
  loading: boolean
  hasActiveFilter?: boolean
  onResetFilters?: () => void
  onDelete: (product: ProductListItem) => void
}

/**
 * UI Kit v2 product catalog data table with thumbnails, SKU/AKD-AKL badges,
 * categories, IDR price range, status badge, quick edit, overflow action menu, and pagination.
 */
export function ProductListTable({
  products,
  totalCount,
  loading,
  hasActiveFilter = false,
  onResetFilters,
  onDelete,
}: ProductListTableProps) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({})
  const [pageIndex, setPageIndex] = useState(0)

  const pageCount = Math.max(1, Math.ceil(products.length / PAGE_SIZE))
  const safePageIndex = Math.min(pageIndex, pageCount - 1)

  useEffect(() => {
    setPageIndex(0)
  }, [products.length])

  const paginatedProducts = useMemo(() => {
    const start = safePageIndex * PAGE_SIZE
    return products.slice(start, start + PAGE_SIZE)
  }, [products, safePageIndex])

  const columns: AdminDataColumn<ProductListItem>[] = useMemo(
    () => [
      {
        key: "thumbnail",
        header: "Foto",
        width: 68,
        render: (product) => {
          const thumb = getProductThumbnail(product)
          return (
            <div
              className="w-10 h-10 rounded-lg border overflow-hidden flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderColor: "var(--id-border)",
                color: "var(--id-text-muted)",
              }}
            >
              {thumb && !brokenImages[product.id] ? (
                <img
                  src={thumb}
                  alt={product.title}
                  className="w-full h-full object-cover"
                  onError={() =>
                    setBrokenImages((prev) => ({
                      ...prev,
                      [product.id]: true,
                    }))
                  }
                />
              ) : (
                <ImageFallbackIcon className="w-4 h-4" />
              )}
            </div>
          )
        },
      },
      {
        key: "title",
        header: "Produk",
        render: (product) => (
          <div className="min-w-[200px] py-1">
            <div
              className="text-sm font-semibold leading-snug"
              style={{ color: "var(--id-heading)" }}
            >
              {product.title}
            </div>
            {product.subtitle ? (
              <div
                className="text-xs mt-0.5 line-clamp-1"
                style={{ color: "var(--id-text-muted)" }}
              >
                {product.subtitle}
              </div>
            ) : product.handle ? (
              <div
                className="text-[11px] font-mono mt-0.5"
                style={{ color: "var(--id-text-muted)" }}
              >
                /{product.handle}
              </div>
            ) : null}
          </div>
        ),
      },
      {
        key: "sku_nie",
        header: "SKU & Izin Edar",
        render: (product) => {
          const sku = getPrimarySku(product)
          const variantCount = (product.variants || []).length
          const nie = String(product.metadata?.nie_akd_akl || "").trim()
          return (
            <div className="flex flex-col gap-1 items-start py-1">
              <span
                className="font-mono text-xs font-semibold"
                style={{ color: "var(--id-text)" }}
              >
                {sku}
                {variantCount > 1 ? (
                  <span
                    className="ml-1.5 text-[11px] font-sans font-normal"
                    style={{ color: "var(--id-text-muted)" }}
                  >
                    (+{variantCount - 1} varian)
                  </span>
                ) : null}
              </span>
              {nie ? (
                <AdminStatusBadge
                  tone="success"
                  label={nie}
                  className="font-mono"
                />
              ) : (
                <span
                  className="text-[11px]"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Belum ada AKD/AKL
                </span>
              )}
            </div>
          )
        },
      },
      {
        key: "categories",
        header: "Kategori",
        render: (product) => {
          const categoryNames = getCategoryNames(product)
          if (categoryNames.length === 0) {
            return (
              <span
                className="text-xs"
                style={{ color: "var(--id-text-muted)" }}
              >
                Tanpa Kategori
              </span>
            )
          }
          return (
            <div className="flex flex-wrap gap-1 py-1">
              {categoryNames.slice(0, 2).map((name) => (
                <AdminStatusBadge key={name} tone="info" label={name} />
              ))}
              {categoryNames.length > 2 ? (
                <AdminStatusBadge
                  tone="neutral"
                  label={`+${categoryNames.length - 2}`}
                />
              ) : null}
            </div>
          )
        },
      },
      {
        key: "price",
        header: "Harga",
        align: "right",
        mono: true,
        render: (product) => (
          <span
            className="font-mono text-xs font-semibold whitespace-nowrap"
            style={{ color: "var(--id-text)" }}
          >
            {getProductPriceLabel(product)}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (product) => {
          const isPublished =
            (product.status || "").toLowerCase() === "published"
          return (
            <AdminStatusBadge
              tone={isPublished ? "success" : "neutral"}
              label={isPublished ? "Aktif" : "Draft"}
            />
          )
        },
      },
      {
        key: "actions",
        header: "Aksi",
        align: "right",
        width: 136,
        render: (product) => {
          const editPath = `/app/catalog-products/${encodeURIComponent(product.id)}`
          const advancedPath = `/app/products/${encodeURIComponent(product.id)}`
          const groups: AdminActionMenuGroup[] = [
            {
              actions: [
                {
                  label: "Edit Produk",
                  icon: <PencilSquare className="w-4 h-4" />,
                  onClick: () => navigateAdmin(editPath),
                },
                {
                  label: "Buka Tampilan Lanjutan",
                  icon: <ArrowUpRightOnBox className="w-4 h-4" />,
                  onClick: () => navigateAdmin(advancedPath),
                },
              ],
            },
            {
              actions: [
                {
                  label: "Hapus Produk",
                  icon: <Trash className="w-4 h-4" />,
                  danger: true,
                  onClick: () => onDelete(product),
                },
              ],
            },
          ]

          return (
            <div className="inline-flex items-center justify-end gap-1.5">
              <Button
                type="button"
                variant="secondary"
                size="small"
                onClick={(e) => {
                  e.stopPropagation()
                  navigateAdmin(editPath)
                }}
              >
                <PencilSquare className="w-3.5 h-3.5" />
                Edit
              </Button>
              <AdminActionMenu
                ariaLabel={`Aksi untuk ${product.title}`}
                groups={groups}
              />
            </div>
          )
        },
      },
    ],
    [brokenImages, onDelete]
  )

  return (
    <AdminDataTable
      columns={columns}
      rows={paginatedProducts}
      getRowId={(row) => row.id}
      loading={loading}
      onRowClick={(product) =>
        navigateAdmin(`/app/catalog-products/${encodeURIComponent(product.id)}`)
      }
      empty={
        <AdminEmptyState
          title="Tidak ada produk yang cocok"
          description={
            hasActiveFilter
              ? "Ubah kata kunci pencarian, filter status, atau kategori untuk melihat produk lainnya."
              : "Mulai tambahkan produk medis pertama ke katalog Interdispo."
          }
          action={
            hasActiveFilter && onResetFilters ? (
              <Button
                type="button"
                variant="secondary"
                size="small"
                onClick={onResetFilters}
              >
                Reset Filter
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="small"
                onClick={() => navigateAdmin("/app/catalog-products/new")}
              >
                Tambah Produk
              </Button>
            )
          }
        />
      }
      footer={
        products.length > 0 ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs" style={{ color: "var(--id-text-muted)" }}>
              Total katalog:{" "}
              <strong style={{ color: "var(--id-text)" }}>{totalCount}</strong>{" "}
              produk
            </span>
            <Table.Pagination
              className="px-0 py-0"
              count={products.length}
              pageSize={PAGE_SIZE}
              pageIndex={safePageIndex}
              pageCount={pageCount}
              canPreviousPage={safePageIndex > 0 && !loading}
              canNextPage={safePageIndex < pageCount - 1 && !loading}
              previousPage={() => setPageIndex((p) => Math.max(0, p - 1))}
              nextPage={() =>
                setPageIndex((p) => Math.min(pageCount - 1, p + 1))
              }
              translations={{
                of: "dari",
                results: "produk",
                pages: "halaman",
                prev: "Sebelumnya",
                next: "Berikutnya",
              }}
            />
          </div>
        ) : null
      }
    />
  )
}
