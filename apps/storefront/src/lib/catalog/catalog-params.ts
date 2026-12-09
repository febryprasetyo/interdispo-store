import type { ProductQueryOptions } from "@/lib/api/types"

export type SortOption = "popular" | "price-asc" | "price-desc" | "discount"
export type IzinEdarFilter = "all" | "akd" | "akl"

export const SORT_LABELS: Record<SortOption, string> = {
  popular: "Terpopuler",
  "price-asc": "Harga Terendah",
  "price-desc": "Harga Tertinggi",
  discount: "Diskon Terbesar",
}

export const CATALOG_PAGE_LIMIT = 100

export function parseSortParam(value: string | null): SortOption {
  return value !== null && Object.hasOwn(SORT_LABELS, value) ? (value as SortOption) : "popular"
}

export function parseIzinParam(value: string | null): IzinEdarFilter {
  const normalized = value?.trim().toLowerCase()
  return normalized === "akd" || normalized === "akl" ? normalized : "all"
}

export function parseInStockParam(value: string | null): boolean {
  const normalized = value?.trim().toLowerCase()
  return normalized === "true" || normalized === "1"
}

export function parsePriceParam(value: string | null): number | null {
  if (!value) return null
  const digits = value.replace(/\D/g, "")
  if (!digits) return null
  const parsed = Number.parseInt(digits, 10)
  return !Number.isNaN(parsed) && parsed > 0 ? parsed : null
}

export interface CatalogFilterState {
  activeQuery: string
  sortBy: SortOption
  izinEdar: IzinEdarFilter
  inStockOnly: boolean
  appliedMinPrice: number | null
  appliedMaxPrice: number | null
}

/** Reads catalog filters from the URL (category comes from the path, not the query). */
export function parseCatalogFilters(params: URLSearchParams): CatalogFilterState {
  return {
    activeQuery: params.get("q") || "",
    sortBy: parseSortParam(params.get("sort")),
    izinEdar: parseIzinParam(params.get("izin")),
    inStockOnly: parseInStockParam(params.get("inStock")),
    appliedMinPrice: parsePriceParam(params.get("minPrice")),
    appliedMaxPrice: parsePriceParam(params.get("maxPrice")),
  }
}

/** Product query for a catalog URL; shared by the server render and any client refetch. */
export function catalogProductQuery(
  params: URLSearchParams,
  categorySlug?: string
): ProductQueryOptions {
  const f = parseCatalogFilters(params)
  return {
    kategori: categorySlug || undefined,
    q: f.activeQuery || undefined,
    izin: f.izinEdar === "all" ? undefined : f.izinEdar,
    inStock: f.inStockOnly || undefined,
    minPrice: f.appliedMinPrice ?? undefined,
    maxPrice: f.appliedMaxPrice ?? undefined,
    sort: f.sortBy,
    limit: CATALOG_PAGE_LIMIT,
  }
}
