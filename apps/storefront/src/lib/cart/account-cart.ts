import type { SavedCartLine, SavedCartPayload } from "@interdispo/shared-types"
import { storefrontApi } from "@/lib/api/client"
import type { CartItem } from "@/context/CartContext"
import { findLineVariant } from "./cart-line"

const ACCOUNT_CART_ENDPOINT = "/api/store/interdispo/account/cart"

/** Which account the browser cart belongs to; absent = guest cart (merged into the account on login). */
export const CART_OWNER_STORAGE_KEY = "interdispo_storefront_cart_owner"

export function readCartOwner(): string | null {
  try {
    return window.localStorage.getItem(CART_OWNER_STORAGE_KEY)
  } catch {
    return null
  }
}

export function writeCartOwner(customerId: string | null): void {
  try {
    if (customerId) window.localStorage.setItem(CART_OWNER_STORAGE_KEY, customerId)
    else window.localStorage.removeItem(CART_OWNER_STORAGE_KEY)
  } catch {
    // Storage disabled: the next login treats the cart as a guest cart.
  }
}

/** Lean server representation of the cart; product data is re-read from the catalog on load. */
export function toSavedLines(items: CartItem[]): SavedCartLine[] {
  return items.map((item) => ({
    productSlug: item.product.slug,
    productId: item.product.id,
    sku: item.sku,
    ...(item.variantId ? { variantId: item.variantId } : {}),
    ...(item.variantLabel ? { variantLabel: item.variantLabel } : {}),
    quantity: item.quantity,
  }))
}

/** Rebuilds cart lines from the live catalog. Throws if the catalog cannot be reached. */
export async function hydrateSavedLines(lines: SavedCartLine[]): Promise<CartItem[]> {
  const rebuilt = await Promise.all(
    lines.map(async (line): Promise<CartItem | null> => {
      const detail = await storefrontApi.getProductBySlug(line.productSlug)
      if (!detail) return null // product removed from the catalog
      const live = detail.product
      const variant = findLineVariant(live, line)
      if (variant) {
        return {
          product: live,
          sku: variant.sku,
          ...(variant.id || line.variantId ? { variantId: variant.id || line.variantId } : {}),
          variantLabel: variant.label ?? line.variantLabel,
          unitPrice: variant.price,
          quantity: Math.min(line.quantity, Math.max(1, variant.stock)),
        }
      }
      const sameLine = line.sku ? live.sku === line.sku : Boolean(line.variantId) && live.variantId === line.variantId
      if (!sameLine) return null
      return {
        product: live,
        sku: line.sku,
        ...(live.variantId || line.variantId ? { variantId: live.variantId || line.variantId } : {}),
        unitPrice: live.price,
        quantity: Math.min(line.quantity, Math.max(1, live.stock)),
      }
    })
  )
  return rebuilt.filter((item): item is CartItem => item !== null)
}

/** Loads the logged-in customer's saved cart; null when it cannot be loaded. */
export async function fetchSavedCart(): Promise<SavedCartPayload | null> {
  try {
    const res = await fetch(ACCOUNT_CART_ENDPOINT, { cache: "no-store" })
    if (!res.ok) return null
    const data = (await res.json()) as Partial<SavedCartPayload>
    return { items: Array.isArray(data.items) ? data.items : [], updatedAt: data.updatedAt ?? null }
  } catch {
    return null
  }
}

/** Saves the cart to the logged-in customer's account; false when the save failed. */
export async function pushSavedCart(lines: SavedCartLine[]): Promise<boolean> {
  try {
    const res = await fetch(ACCOUNT_CART_ENDPOINT, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: lines }),
      keepalive: true,
    })
    return res.ok
  } catch {
    return false
  }
}
