import { RefreshIcon, SearchIcon } from "../ui"
import type { ProductCategory, ProductStatusFilter } from "./types"

export interface ProductFilterBarProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  categoryFilter: string
  onCategoryFilterChange: (value: string) => void
  statusFilter: ProductStatusFilter
  onStatusFilterChange: (value: ProductStatusFilter) => void
  categories: ProductCategory[]
  onRefresh: () => void
}

/**
 * Search input, category/status filters, and refresh control for the catalog products list.
 */
export function ProductFilterBar({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  categories,
  onRefresh,
}: ProductFilterBarProps) {
  return (
    <div
      className="rounded-xl border p-4 shadow-sm flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
      }}
    >
      <div className="relative flex-1 min-w-0">
        <span
          className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: "var(--id-text-muted)" }}
        >
          <SearchIcon className="w-4 h-4" />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari judul produk, SKU, atau nomor AKD/AKL..."
          className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/30"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryFilterChange(e.target.value)}
          aria-label="Filter kategori produk"
          className="rounded-lg border px-3 py-2 text-xs font-semibold outline-none cursor-pointer"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          <option value="all">Semua Kategori</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            onStatusFilterChange(e.target.value as ProductStatusFilter)
          }
          aria-label="Filter status produk"
          className="rounded-lg border px-3 py-2 text-xs font-semibold outline-none cursor-pointer"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          <option value="all">Semua Status</option>
          <option value="published">Aktif (Published)</option>
          <option value="draft">Draft</option>
        </select>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors hover:opacity-85 cursor-pointer"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          <RefreshIcon className="w-3.5 h-3.5" />
          Muat Ulang
        </button>
      </div>
    </div>
  )
}
