/**
 * Storefront-facing catalog shapes produced by the backend hydrator.
 * Aliases of the shared catalog contracts in packages/shared-types/src/catalog.ts.
 */

import type {
  Category,
  Product,
  ProductVariant,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export type StorefrontCategory = Category
export type StorefrontProduct = Product
export type StorefrontProductVariant = ProductVariant

export interface HealthTipPayload {
  id: string
  slug: string
  img: string
  tag: string
  col: string
  dt: string
  title: string
  excerpt: string
  href: string
  externalHref: string | null
}
