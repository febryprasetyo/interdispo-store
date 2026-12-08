import type { Product, ProductVariant } from "@interdispo/shared-types"

/** The fields that identify a cart line; kept structural so tests and backups can use plain objects. */
export interface CartLineIdentity {
  sku: string
  variantId?: string
  product: Pick<Product, "id">
}

/**
 * Stable id of a cart line. Usually the SKU, but a variant may have no SKU (Admin "Varian Tanpa SKU"),
 * so it falls back to the Medusa variant id, then the product id.
 */
export function cartLineKey(item: CartLineIdentity): string {
  if (item.sku) return item.sku
  if (item.variantId) return `variant:${item.variantId}`
  return `product:${item.product.id}`
}

/** The variant a line refers to, matched by variant id first, then by a non-empty SKU. */
export function findLineVariant(product: Pick<Product, "variants">, item: { sku: string; variantId?: string }): ProductVariant | undefined {
  const variants = product.variants ?? []
  return (
    (item.variantId ? variants.find((v) => v.id === item.variantId) : undefined) ??
    (item.sku ? variants.find((v) => v.sku === item.sku) : undefined)
  )
}

/** Checkout payload for one line: never sends an empty SKU (the API rejects it), prefers the variant id. */
export function checkoutLinePayload(item: { sku: string; variantId?: string; quantity: number }): {
  variantId?: string
  sku?: string
  quantity: number
} {
  return {
    ...(item.variantId ? { variantId: item.variantId } : {}),
    ...(item.sku ? { sku: item.sku } : {}),
    quantity: item.quantity,
  }
}
