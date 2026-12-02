import type { ProductQueryParams, ProductSort } from "@interdispo/shared-types"

const SORTS: ProductSort[] = ["popular", "discount", "price-asc", "price-desc", "newest"]

/** Serializes catalog query options to `/store/interdispo/products` search params (backend names). */
export function productQueryToSearchParams(opts: ProductQueryParams = {}): URLSearchParams {
  const params = new URLSearchParams()
  if (opts.kategori) params.set("kategori", opts.kategori)
  if (opts.q?.trim()) params.set("q", opts.q.trim())
  if (opts.izin) params.set("izin", opts.izin)
  if (opts.inStock) params.set("inStock", "true")
  if (typeof opts.minPrice === "number" && opts.minPrice > 0) params.set("minPrice", String(opts.minPrice))
  if (typeof opts.maxPrice === "number" && opts.maxPrice > 0) params.set("maxPrice", String(opts.maxPrice))
  if (opts.sort && opts.sort !== "popular") params.set("sort", opts.sort)
  if (typeof opts.limit === "number") params.set("limit", String(opts.limit))
  if (typeof opts.offset === "number" && opts.offset > 0) params.set("offset", String(opts.offset))
  return params
}

const positive = (v: string | null): number | undefined => {
  if (v === null || v.trim() === "") return undefined
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

/** Parses incoming search params (new + legacy names) into catalog query options. */
export function parseProductSearchParams(sp: URLSearchParams): ProductQueryParams {
  const izinRaw = sp.get("izin")?.toLowerCase()
  const sortRaw = sp.get("sort") as ProductSort | null
  return {
    kategori: sp.get("kategori") ?? sp.get("categorySlug") ?? undefined,
    q: (sp.get("q") ?? sp.get("search") ?? undefined)?.slice(0, 100),
    izin: izinRaw === "akd" || izinRaw === "akl" ? izinRaw : sp.get("akdOnly") === "true" ? "akd" : undefined,
    inStock: sp.get("inStock") === "true" || sp.get("inStockOnly") === "true" || undefined,
    minPrice: positive(sp.get("minPrice")),
    maxPrice: positive(sp.get("maxPrice")),
    sort: sortRaw && SORTS.includes(sortRaw) ? sortRaw : undefined,
    limit: positive(sp.get("limit")),
    offset: positive(sp.get("offset")),
  }
}
