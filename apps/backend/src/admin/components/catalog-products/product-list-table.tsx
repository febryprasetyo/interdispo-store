import { useState } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatRupiah, getStatusToneStyle } from "../../lib/format"
import { EditIcon, ImageFallbackIcon, TrashIcon } from "../ui"
import type { ProductListItem } from "./types"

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
    } else if (variant.prices?.[0] && typeof variant.prices[0].amount === "number") {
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

function getCategoryLabel(product: ProductListItem): string {
  if (product.categories && product.categories.length > 0 && product.categories[0]?.name) {
    return product.categories[0].name
  }
  const metaCat = product.metadata?.category_name
  if (typeof metaCat === "string" && metaCat.trim()) return metaCat.trim()
  return "Tanpa Kategori"
}

export interface ProductListTableProps {
  products: ProductListItem[]
  totalCount: number
  loading: boolean
  onDelete: (product: ProductListItem) => void
}

/**
 * Product catalog table displaying thumbnails, SKU/AKD-AKL badges, categories, IDR pricing, and actions.
 */
export function ProductListTable({
  products,
  totalCount,
  loading,
  onDelete,
}: ProductListTableProps) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({})

  return (
    <div
      className="rounded-xl border shadow-sm overflow-hidden"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
      }}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              className="border-b text-[11px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--id-table-head)",
                borderColor: "var(--id-border)",
                color: "var(--id-text-muted)",
              }}
            >
              <th className="py-3 px-4 w-16">Foto</th>
              <th className="py-3 px-4 min-w-[240px]">Produk</th>
              <th className="py-3 px-4 min-w-[180px]">SKU &amp; Izin Edar</th>
              <th className="py-3 px-4 min-w-[140px]">Kategori</th>
              <th className="py-3 px-4 min-w-[130px]">Harga</th>
              <th className="py-3 px-4 min-w-[110px]">Status</th>
              <th className="py-3 px-4 text-right min-w-[130px]">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: "var(--id-border)" }}>
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-12 text-center text-sm font-medium"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Memuat daftar produk...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center">
                  <div
                    className="text-sm font-semibold"
                    style={{ color: "var(--id-heading)" }}
                  >
                    Tidak ada produk yang cocok
                  </div>
                  <p
                    className="text-xs mt-1"
                    style={{ color: "var(--id-text-muted)" }}
                  >
                    Coba ubah kata kunci pencarian atau tambahkan produk baru.
                  </p>
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const thumb = getProductThumbnail(product)
                const sku = getPrimarySku(product)
                const nie = String(product.metadata?.nie_akd_akl || "").trim()
                const categoryName = getCategoryLabel(product)
                const priceLabel = getProductPriceLabel(product)
                const isPublished =
                  (product.status || "").toLowerCase() === "published"
                const variantCount = (product.variants || []).length

                return (
                  <tr
                    key={product.id}
                    className="transition-colors hover:bg-slate-500/5"
                    style={{ borderColor: "var(--id-border)" }}
                  >
                    {/* Thumbnail */}
                    <td className="py-3 px-4">
                      <div
                        className="w-11 h-11 rounded-lg border overflow-hidden flex items-center justify-center shrink-0"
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
                          <ImageFallbackIcon className="w-5 h-5" />
                        )}
                      </div>
                    </td>

                    {/* Title & Subtitle */}
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() =>
                          navigateAdmin(`/app/catalog-products/${product.id}`)
                        }
                        className="text-left group cursor-pointer"
                      >
                        <div
                          className="text-sm font-bold group-hover:underline leading-snug"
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
                      </button>
                    </td>

                    {/* SKU & Izin Edar */}
                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-1 items-start">
                        <span
                          className="font-mono text-xs font-semibold"
                          style={{ color: "var(--id-text)" }}
                        >
                          {sku}
                          {variantCount > 1 ? (
                            <span
                              className="ml-1.5 text-[10px] font-sans font-medium"
                              style={{ color: "var(--id-text-muted)" }}
                            >
                              (+{variantCount - 1} varian)
                            </span>
                          ) : null}
                        </span>
                        {nie ? (
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded font-mono text-[10px] font-bold"
                            style={getStatusToneStyle("success")}
                          >
                            {nie}
                          </span>
                        ) : (
                          <span
                            className="text-[11px]"
                            style={{ color: "var(--id-text-muted)" }}
                          >
                            Belum ada AKD/AKL
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-4">
                      <span
                        className="text-xs font-medium"
                        style={{ color: "var(--id-text)" }}
                      >
                        {categoryName}
                      </span>
                    </td>

                    {/* Price */}
                    <td className="py-3 px-4">
                      <span
                        className="font-mono text-xs font-bold whitespace-nowrap"
                        style={{ color: "var(--id-text)" }}
                      >
                        {priceLabel}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] ${
                          isPublished ? "font-bold" : "font-semibold"
                        }`}
                        style={getStatusToneStyle(
                          isPublished ? "success" : "neutral"
                        )}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isPublished ? "bg-teal-500" : "bg-slate-400"
                          }`}
                        />
                        {isPublished ? "Aktif" : "Draft"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            navigateAdmin(`/app/catalog-products/${product.id}`)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors hover:opacity-85 cursor-pointer"
                          style={{
                            backgroundColor: "var(--id-tint)",
                            borderColor: "var(--id-badge-blue-border)",
                            color: "var(--id-primary)",
                          }}
                        >
                          <EditIcon className="w-3.5 h-3.5" />
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(product)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          style={{ borderColor: "var(--id-border)" }}
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <div
        className="px-4 py-3 border-t text-xs flex items-center justify-between"
        style={{
          borderColor: "var(--id-border)",
          color: "var(--id-text-muted)",
        }}
      >
        <span>
          Menampilkan <strong style={{ color: "var(--id-text)" }}>{products.length}</strong>{" "}
          dari <strong style={{ color: "var(--id-text)" }}>{totalCount}</strong> produk
        </span>
      </div>
    </div>
  )
}
