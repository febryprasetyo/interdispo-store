/**
 * Storefront catalog contracts (single source of truth for backend `/store/interdispo/*`
 * responses and the Next.js storefront). Ratings are intentionally absent: there is no
 * review process yet, so the storefront never shows star ratings or review counts.
 */
import type { MedicalProductMetadata } from "./index.js"

export interface Category {
  id: string
  slug: string
  name: string
  description: string
  skuCount: number
  variantCount: number
  accentColor: string
  iconName: string
  seoTitle?: string
  seoDescription?: string
  introText?: string
}

export interface ProductVariant {
  /** Medusa `product_variant.id` (empty for mock fallback data). */
  id?: string
  label: string
  sku: string
  price: number
  originalPrice?: number
  stock: number
}

export interface Product {
  id: string
  slug: string
  sku: string
  /** Medusa variant behind the top-level `sku` / `price`; lets a variant without SKU still be ordered. */
  variantId?: string
  title: string
  shortName: string
  /** Optional custom <title> / meta description; absent means auto-generated. */
  seoTitle?: string
  seoDescription?: string
  categoryId: string
  categorySlug: string
  categoryName: string
  price: number
  originalPrice?: number
  discountPercent?: number
  stock: number
  isBestDeal?: boolean
  isBestSeller?: boolean
  /** Hidden until Medusa checkout can count completed orders (Phase 2). */
  soldCount?: number
  metadata: MedicalProductMetadata
  weightGrams: number
  dimensionsCm: string
  description: string
  /** Primary image (first of `images`). */
  imageUrl: string
  /** All product images ordered by rank. */
  images: string[]
  clinicalSpecs: { label: string; value: string }[]
  material?: string
  storageGuide?: string
  warrantyPolicy?: string
  variants?: ProductVariant[]
}

export type ProductSort = "popular" | "discount" | "price-asc" | "price-desc" | "newest"

export interface ProductQueryParams {
  kategori?: string
  q?: string
  izin?: "akd" | "akl"
  inStock?: boolean
  minPrice?: number
  maxPrice?: number
  sort?: ProductSort
  limit?: number
  offset?: number
}

export interface ProductListResponse {
  products: Product[]
  count: number
  limit: number
  offset: number
}

export interface ProductDetailResponse {
  product: Product
  related: Product[]
}

export interface CategoryListResponse {
  categories: Category[]
}
