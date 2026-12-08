import { storefrontApi } from "@/lib/api/client"
import type { CartItem } from "@/context/CartContext"
import { cartLineKey, findLineVariant } from "./cart-line"

export const CART_STORAGE_KEY_V1 = "interdispo_storefront_cart_v1"
export const CART_STORAGE_KEY = "interdispo_storefront_cart_v2"

/**
 * Re-syncs stored cart lines with the live catalog (by slug, then SKU): replaces mock/stale product
 * objects with Medusa data, refreshes unit prices, and drops lines whose product no longer exists.
 * Network failures keep the line unchanged so the cart is never lost.
 */
export async function refreshCartItems(items: CartItem[]): Promise<{ items: CartItem[]; removed: number }> {
  const refreshed = await Promise.all(
    items.map(async (item): Promise<CartItem | null> => {
      try {
        const detail = await storefrontApi.getProductBySlug(item.product.slug)
        if (!detail) return null
        const live = detail.product
        const variant = findLineVariant(live, item)
        if (variant) return { ...item, product: live, variantId: variant.id || item.variantId, unitPrice: variant.price }
        // Single-variant product: same SKU, or (no SKU) the same default variant.
        const sameLine = item.sku ? live.sku === item.sku : Boolean(item.variantId) && live.variantId === item.variantId
        if (!sameLine) return null
        return { ...item, product: live, variantId: live.variantId || item.variantId, unitPrice: live.price }
      } catch {
        return item
      }
    })
  )
  const kept = refreshed.filter((i): i is CartItem => i !== null)
  return { items: kept, removed: items.length - kept.length }
}

/**
 * Applies a finished re-sync to the cart as it is NOW. The re-sync started from the stored snapshot,
 * so the user may have changed the cart meanwhile: keep their quantities, additions and removals,
 * only refresh product data / prices and drop lines whose product disappeared from the catalog.
 */
export function mergeRefreshedCart(current: CartItem[], snapshot: CartItem[], fresh: CartItem[]): CartItem[] {
  const freshByKey = new Map(fresh.map((item) => [cartLineKey(item), item]))
  const vanished = new Set(snapshot.map(cartLineKey).filter((key) => !freshByKey.has(key)))
  return current
    .filter((item) => !vanished.has(cartLineKey(item)))
    .map((item) => {
      const live = freshByKey.get(cartLineKey(item))
      return live ? { ...item, product: live.product, variantId: live.variantId ?? item.variantId, unitPrice: live.unitPrice } : item
    })
}
