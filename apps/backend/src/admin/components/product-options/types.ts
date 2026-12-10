export interface ProductOptionValue {
  id?: string
  value?: string
}

export interface ProductOption {
  id: string
  title: string
  values?: ProductOptionValue[]
}

export interface VariantPrice {
  amount?: number
  currency_code?: string
}

export interface ProductVariant {
  id: string
  title?: string
  sku?: string | null
  prices?: VariantPrice[]
  options?: Array<{ value?: string; option?: { title?: string } }>
}

export interface AdminProduct {
  id: string
  title: string
  handle?: string
  status?: string
  metadata?: Record<string, unknown> | null
  options?: ProductOption[]
  variants?: ProductVariant[]
}

export type ProductStatusFilter = "all" | "published" | "draft"

export interface ProductOptionsStats {
  totalProducts: number
  totalVariants: number
  uniqueOptions: number
  missingSku: number
}

export interface OptionFormPayload {
  title: string
  values: string[]
}

export interface OptionDeleteTarget {
  product: AdminProduct
  option: ProductOption
}

export interface FeedbackState {
  type: "success" | "error" | "info" | "warning"
  message: string
}

export function getIdrPrice(variant: ProductVariant): number | null {
  if (!variant.prices || variant.prices.length === 0) return null
  const idr = variant.prices.find((p) => p.currency_code?.toLowerCase() === "idr")
  if (idr && typeof idr.amount === "number") return idr.amount
  const first = variant.prices[0]
  return typeof first?.amount === "number" ? first.amount : null
}

export function getProductPriceRange(product: AdminProduct): {
  minPrice: number | null
  maxPrice: number | null
} {
  const prices = (product.variants ?? [])
    .map((v) => getIdrPrice(v))
    .filter((p): p is number => p !== null)

  if (prices.length === 0) {
    return { minPrice: null, maxPrice: null }
  }
  return {
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
  }
}

export function parseOptionValuesInput(raw: string): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const part of raw.split(",")) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(trimmed)
  }
  return result
}
