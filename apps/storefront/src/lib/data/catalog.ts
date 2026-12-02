import { CATEGORIES } from "./categories"
import { PRODUCTS } from "./products"
import type { Category, Product } from "./types"

export { CATEGORIES } from "./categories"
export { PRODUCTS } from "./products"

export function getCategories(): Category[] {
  return CATEGORIES
}

export function getProducts(opts?: {
  categorySlug?: string
  search?: string
  akdOnly?: boolean
  inStockOnly?: boolean
  sort?: "popular" | "price-asc" | "price-desc" | "discount"
}): Product[] {
  let result = [...PRODUCTS]

  if (opts?.categorySlug) {
    result = result.filter((p) => p.categorySlug === opts.categorySlug)
  }

  if (opts?.search) {
    const q = opts.search.trim().toLowerCase()
    if (q.length > 0) {
      result = result.filter((p) => {
        const haystack = [
          p.title,
          p.shortName,
          p.sku,
          p.categoryName,
          p.description,
          p.metadata.nie_akd_akl ?? "",
          p.metadata.kemasan_unit,
        ]
          .join(" ")
          .toLowerCase()
        return haystack.includes(q)
      })
    }
  }

  if (opts?.akdOnly) {
    result = result.filter((p) =>
      (p.metadata.nie_akd_akl ?? "").toUpperCase().startsWith("AKD")
    )
  }

  if (opts?.inStockOnly) {
    result = result.filter((p) => p.stock > 0)
  }

  switch (opts?.sort) {
    case "price-asc":
      result.sort((a, b) => a.price - b.price)
      break
    case "price-desc":
      result.sort((a, b) => b.price - a.price)
      break
    case "discount":
      result.sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))
      break
    case "popular":
    default:
      result.sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))
      break
  }

  return result
}

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug)
}

export function getBestDeals(): Product[] {
  return PRODUCTS.filter((p) => p.isBestDeal).sort(
    (a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0)
  )
}

export function getBestSellers(categorySlug?: string): Product[] {
  let list = PRODUCTS.filter((p) => p.isBestSeller)
  if (categorySlug) {
    list = list.filter((p) => p.categorySlug === categorySlug)
  }
  return list.sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))
}
