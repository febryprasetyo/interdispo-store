export interface ProductCategory {
  id: string
  name: string
  handle?: string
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
  metadata?: Record<string, unknown> | null
}

export interface ProductListItem {
  id: string
  title: string
  subtitle?: string | null
  handle?: string | null
  status?: string
  thumbnail?: string | null
  images?: Array<{ id?: string; url: string }>
  categories?: ProductCategory[]
  variants?: ProductVariant[]
  metadata?: Record<string, unknown> | null
}

export type ProductStatusFilter = "all" | "published" | "draft" | "with_akd"

export interface ProductListStats {
  total: number
  published: number
  draft: number
  withAkd: number
}
