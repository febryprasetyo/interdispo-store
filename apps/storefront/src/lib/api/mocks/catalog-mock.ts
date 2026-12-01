import categoriesJson from "@/mocks/data/categories.json"
import productsJson from "@/mocks/data/products.json"
import type { Category, Product, ProductQueryOptions } from "../types"

export const MOCK_CATEGORIES = categoriesJson as Category[]
export const MOCK_PRODUCTS = productsJson as Product[]

export function mockGetCategories(): Category[] {
  return MOCK_CATEGORIES
}

export function mockGetProducts(
  opts?: ProductQueryOptions
): { products: Product[]; count: number } {
  let result = [...MOCK_PRODUCTS]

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
      result.sort((a, b) => b.soldCount - a.soldCount)
      break
  }

  const totalCount = result.length
  const products =
    typeof opts?.limit === "number" && opts.limit > 0
      ? result.slice(0, opts.limit)
      : result

  return { products, count: totalCount }
}

export function mockGetProductBySlug(
  slug: string
): { product: Product; related: Product[] } | null {
  const product = MOCK_PRODUCTS.find((p) => p.slug === slug)
  if (!product) return null

  const related = MOCK_PRODUCTS.filter(
    (p) => p.categorySlug === product.categorySlug && p.id !== product.id
  )
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 4)

  return { product, related }
}
