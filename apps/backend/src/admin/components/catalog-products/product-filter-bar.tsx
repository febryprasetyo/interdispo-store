import { Button } from "@medusajs/ui"
import {
  AdminFilterToolbar,
  AdminSegmentedControl,
  type AdminSegmentedOption,
  ArrowPath,
  MedusaSelect,
} from "../ui"
import type { ProductCategory, ProductStatusFilter } from "./types"

const PRODUCT_STATUS_OPTIONS: AdminSegmentedOption<ProductStatusFilter>[] = [
  { value: "all", label: "Semua" },
  { value: "published", label: "Aktif" },
  { value: "draft", label: "Draft" },
  { value: "with_akd", label: "Dengan Izin Edar" },
]

export interface ProductFilterBarProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  categoryFilter: string
  onCategoryFilterChange: (value: string) => void
  statusFilter: ProductStatusFilter
  onStatusFilterChange: (value: ProductStatusFilter) => void
  categories: ProductCategory[]
  loading?: boolean
  onRefresh: () => void
}

/**
 * UI Kit v2 filter toolbar for the catalog products list: search, segmented status, category select, and refresh.
 */
export function ProductFilterBar({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  categories,
  loading = false,
  onRefresh,
}: ProductFilterBarProps) {
  return (
    <AdminFilterToolbar
      search={{
        value: searchQuery,
        onChange: onSearchChange,
        placeholder: "Cari nama produk, SKU, atau nomor AKD/AKL...",
      }}
      filters={
        <>
          <AdminSegmentedControl
            label="Filter status produk"
            options={PRODUCT_STATUS_OPTIONS}
            value={statusFilter}
            onChange={onStatusFilterChange}
          />
          <div className="w-48">
            <MedusaSelect
              size="small"
              value={categoryFilter}
              onValueChange={onCategoryFilterChange}
            >
              <MedusaSelect.Trigger aria-label="Filter kategori produk">
                <MedusaSelect.Value placeholder="Semua Kategori" />
              </MedusaSelect.Trigger>
              <MedusaSelect.Content>
                <MedusaSelect.Item value="all">Semua Kategori</MedusaSelect.Item>
                {categories.map((cat) => (
                  <MedusaSelect.Item key={cat.id} value={cat.id}>
                    {cat.name}
                  </MedusaSelect.Item>
                ))}
              </MedusaSelect.Content>
            </MedusaSelect>
          </div>
        </>
      }
      actions={
        <Button
          type="button"
          variant="secondary"
          size="small"
          disabled={loading}
          onClick={onRefresh}
        >
          <ArrowPath className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Muat ulang
        </Button>
      }
    />
  )
}
