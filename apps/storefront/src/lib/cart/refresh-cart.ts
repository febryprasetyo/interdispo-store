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
