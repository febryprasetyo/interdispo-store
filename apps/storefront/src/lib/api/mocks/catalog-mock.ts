import categoriesJson from "@/mocks/data/categories.json"
import { PRODUCTS } from "@/lib/data/products"
import type { Category, Product, ProductListResponse, ProductQueryOptions } from "../types"

export const MOCK_CATEGORIES = categoriesJson as Category[]
export const MOCK_PRODUCTS: Product[] = PRODUCTS

export function mockGetCategories(): Category[] {
  return MOCK_CATEGORIES
}

/** Offline mirror of the backend catalog filter (apps/backend/src/lib/catalog/product-filters.ts). */
export function mockGetProducts(opts: ProductQueryOptions = {}): ProductListResponse {
  const age = new Map(MOCK_PRODUCTS.map((p, i) => [p.id, i]))
  const newer = (a: Product, b: Product) => (age.get(b.id) ?? 0) - (age.get(a.id) ?? 0)
  const popular = (a: Product, b: Product) =>
    Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) || (b.soldCount ?? 0) - (a.soldCount ?? 0) || newer(a, b)
  const permit = (p: Product) => ((p.metadata.nie_akd_akl ?? "").trim().toUpperCase().startsWith("AKL") ? "akl" : "akd")
  const terms = (opts.q ?? "").toLowerCase().split(/\s+/).filter(Boolean)

  const filtered = MOCK_PRODUCTS.filter((p) => {
    const haystack = [p.title, p.shortName, p.sku, p.metadata.nie_akd_akl ?? "", p.categoryName, ...(p.variants ?? []).map((v) => v.sku)]
      .join(" ")
      .toLowerCase()
    return (
      (!opts.kategori || p.categorySlug === opts.kategori) &&
      (!opts.izin || permit(p) === opts.izin) &&
      (!opts.inStock || p.stock > 0) &&
      (opts.minPrice === undefined || p.price >= opts.minPrice) &&
      (opts.maxPrice === undefined || p.price <= opts.maxPrice) &&
      terms.every((t) => haystack.includes(t))
    )
  })

  const sort = opts.sort ?? "popular"
  const comparators: Record<string, (a: Product, b: Product) => number> = {
    popular,
    discount: (a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0) || popular(a, b),
    "price-asc": (a, b) => a.price - b.price || popular(a, b),
    "price-desc": (a, b) => b.price - a.price || popular(a, b),
    newest: newer,
  }
  const sorted = [...filtered].sort(comparators[sort] ?? popular)
  const limit = Math.min(Math.max(Math.floor(opts.limit ?? 48), 1), 100)
  const offset = Math.max(Math.floor(opts.offset ?? 0), 0)
  return { products: sorted.slice(offset, offset + limit), count: sorted.length, limit, offset }
}

export function mockGetProductBySlug(
  slug: string
): { product: Product; related: Product[] } | null {
  const product = MOCK_PRODUCTS.find((p) => p.slug === slug)
  if (!product) return null

  const related = MOCK_PRODUCTS.filter(
    (p) => p.categorySlug === product.categorySlug && p.id !== product.id
  )
    .sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))
    .slice(0, 4)

  return { product, related }
}
