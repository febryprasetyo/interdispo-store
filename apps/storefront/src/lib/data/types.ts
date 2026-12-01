export type {
  MedicalProductMetadata,
  PaymentChannel,
  PaymentAttemptStatus,
  PaymentInstruction,
  BiteshipRateOption,
} from "@interdispo/shared-types"

import type { MedicalProductMetadata } from "@interdispo/shared-types"

export interface Category {
  id: string
  slug: string
  name: string
  description: string
  skuCount: number
  variantCount: number
  accentColor: string
  iconName: string
}

export interface ProductVariant {
  id: string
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
  title: string
  shortName: string
  categoryId: string
  categorySlug: string
  categoryName: string
  price: number
  originalPrice?: number
  discountPercent?: number
  stock: number
  isBestDeal?: boolean
  isBestSeller?: boolean
  rating: number
  reviewCount: number
  soldCount: number
  metadata: MedicalProductMetadata
  weightGrams: number
  dimensionsCm: string
  description: string
  imageUrl: string
  clinicalSpecs: { label: string; value: string }[]
  variants?: ProductVariant[]
}
