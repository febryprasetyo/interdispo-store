/**
 * One line of a customer's account cart, stored server-side so the cart follows the account
 * across devices. Product data, price and stock are always re-read from the live catalog.
 */
export interface SavedCartLine {
  /** Product handle used to re-load the product from the catalog. */
  productSlug: string
  productId: string
  /** May be empty for a variant without SKU; `variantId` then identifies the line. */
  sku: string
  variantId?: string
  variantLabel?: string
  quantity: number
}

export interface SavedCartPayload {
  items: SavedCartLine[]
  updatedAt: string | null
}
