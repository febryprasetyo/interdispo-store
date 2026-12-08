import { storefrontApi } from "@/lib/api/client"
import type { CartItem } from "@/context/CartContext"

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
        const variant = live.variants?.find((v) => v.sku === item.sku)
        const sameSku = variant || live.sku === item.sku
        if (!sameSku) return null
        return { ...item, product: live, unitPrice: variant?.price ?? live.price }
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
  const freshBySku = new Map(fresh.map((item) => [item.sku, item]))
  const vanished = new Set(snapshot.filter((item) => !freshBySku.has(item.sku)).map((item) => item.sku))
  return current
    .filter((item) => !vanished.has(item.sku))
    .map((item) => {
      const live = freshBySku.get(item.sku)
      return live ? { ...item, product: live.product, unitPrice: live.unitPrice } : item
    })
}
