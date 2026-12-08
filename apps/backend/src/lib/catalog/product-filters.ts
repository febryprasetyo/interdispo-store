import type { ProductQueryParams, ProductSort } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { StorefrontProduct } from "../cms/catalog-types"

export const DEFAULT_PRODUCT_LIMIT = 48
export const MAX_PRODUCT_LIMIT = 100
const MAX_QUERY_LENGTH = 100
const SORTS: ProductSort[] = ["popular", "discount", "price-asc", "price-desc", "newest"]

export type ParsedProductQuery = ProductQueryParams & { sort: ProductSort; limit: number; offset: number }

const first = (v: unknown): string | undefined => {
  if (Array.isArray(v)) return first(v[0])
  return typeof v === "string" && v.trim() ? v.trim() : undefined
}
const positiveNumber = (v: unknown): number | undefined => {
  const n = Number(first(v))
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

/** Normalizes raw query params (new names + legacy `categorySlug`, `search`, `akdOnly`, `inStockOnly`). */
export function parseProductQuery(raw: Record<string, unknown>): ParsedProductQuery {
  const izinRaw = first(raw.izin)?.toLowerCase()
  const izin = izinRaw === "akd" || izinRaw === "akl" ? izinRaw : first(raw.akdOnly) === "true" ? "akd" : undefined
  const sortRaw = first(raw.sort) as ProductSort | undefined
  const limit = Math.floor(positiveNumber(raw.limit) ?? DEFAULT_PRODUCT_LIMIT)
  return {
    kategori: first(raw.kategori) ?? first(raw.categorySlug),
    q: (first(raw.q) ?? first(raw.search))?.slice(0, MAX_QUERY_LENGTH),
    izin,
    inStock: first(raw.inStock) === "true" || first(raw.inStockOnly) === "true",
    minPrice: positiveNumber(raw.minPrice),
    maxPrice: positiveNumber(raw.maxPrice),
    sort: sortRaw && SORTS.includes(sortRaw) ? sortRaw : "popular",
    limit: Math.min(Math.max(limit, 1), MAX_PRODUCT_LIMIT),
    offset: Math.floor(positiveNumber(raw.offset) ?? 0),
  }
}

const permitType = (p: StorefrontProduct) => (p.metadata.nie_akd_akl?.trim().toUpperCase().startsWith("AKL") ? "akl" : "akd")

function matchesSearch(p: StorefrontProduct, q: string): boolean {
  const haystack = [p.title, p.shortName, p.sku, p.metadata.nie_akd_akl ?? "", p.categoryName, ...(p.variants ?? []).map((v) => v.sku)]
    .join(" ")
    .toLowerCase()
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term))
}

/**
 * Filters, sorts and paginates the published catalog. `catalog` must be in creation order
 * (oldest first) so "newest" and popular tie-breaks work without a timestamp field.
 */
export function filterAndSortProducts(catalog: StorefrontProduct[], query: ParsedProductQuery) {
  const age = new Map(catalog.map((p, i) => [p.id, i]))
  const newer = (a: StorefrontProduct, b: StorefrontProduct) => (age.get(b.id) ?? 0) - (age.get(a.id) ?? 0)
  const popular = (a: StorefrontProduct, b: StorefrontProduct) =>
    Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) || (b.soldCount ?? 0) - (a.soldCount ?? 0) || newer(a, b)

  const filtered = catalog.filter(
    (p) =>
      (!query.kategori || p.categorySlug === query.kategori) &&
      (!query.izin || permitType(p) === query.izin) &&
      (!query.inStock || p.stock > 0) &&
      (query.minPrice === undefined || p.price >= query.minPrice) &&
      (query.maxPrice === undefined || p.price <= query.maxPrice) &&
      (!query.q || matchesSearch(p, query.q))
  )

  const comparators: Record<ProductSort, (a: StorefrontProduct, b: StorefrontProduct) => number> = {
    popular,
    discount: (a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0) || popular(a, b),
    "price-asc": (a, b) => a.price - b.price || popular(a, b),
    "price-desc": (a, b) => b.price - a.price || popular(a, b),
    newest: newer,
  }
  const sorted = [...filtered].sort(comparators[query.sort])

  return {
    products: sorted.slice(query.offset, query.offset + query.limit),
    count: sorted.length,
    limit: query.limit,
    offset: query.offset,
  }
}

/**
 * Up to `limit` other published products: prioritizes the same category (popular first),
 * then backfills with popular products from other categories so the section is always populated.
 */
export function relatedProducts(catalog: StorefrontProduct[], product: StorefrontProduct, limit = 4): StorefrontProduct[] {
  const sameCategory = catalog.filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
  const primary = filterAndSortProducts(sameCategory, { sort: "popular", limit, offset: 0 }).products
  if (primary.length >= limit) return primary

  const remaining = limit - primary.length
  const otherCategories = catalog.filter((p) => p.id !== product.id && p.categorySlug !== product.categorySlug)
  const fallback = filterAndSortProducts(otherCategories, { sort: "popular", limit: remaining, offset: 0 }).products
  return [...primary, ...fallback]
}
