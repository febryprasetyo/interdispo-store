import type { CartItem } from "@/context/CartContext"
import { cartLineKey } from "./cart-line"

export const ORDER_CART_BACKUP_KEY = "interdispo_storefront_order_cart_backup_v1"

interface OrderCartBackup {
  displayId: string
  items: CartItem[]
}

/**
 * Checkout empties the cart once the order exists. "Batalkan & Kembalikan Cart" needs those lines
 * back, so the cart is kept here (per order) until the order is paid, cancelled or abandoned.
 */
export function saveOrderCartBackup(displayId: string, items: CartItem[]): void {
  try {
    window.localStorage.setItem(ORDER_CART_BACKUP_KEY, JSON.stringify({ displayId, items } satisfies OrderCartBackup))
  } catch {
    // Storage full or disabled: cancelling still works, only the cart cannot be restored.
  }
}

/** Returns and removes the saved cart for this order; null when there is none (or it belongs to another order). */
export function takeOrderCartBackup(displayId: string): CartItem[] | null {
  try {
    const raw = window.localStorage.getItem(ORDER_CART_BACKUP_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<OrderCartBackup>
    if (parsed.displayId !== displayId || !Array.isArray(parsed.items)) return null
    window.localStorage.removeItem(ORDER_CART_BACKUP_KEY)
    return parsed.items
  } catch {
    return null
  }
}

export function clearOrderCartBackup(): void {
  try {
    window.localStorage.removeItem(ORDER_CART_BACKUP_KEY)
  } catch {
    // ignore
  }
}

/** Adds restored lines to the current cart, summing quantities for the same line (SKU or variant). */
export function mergeRestoredItems(current: CartItem[], restored: CartItem[]): CartItem[] {
  const next = current.map((item) => ({ ...item }))
  for (const line of restored) {
    const existing = next.find((item) => cartLineKey(item) === cartLineKey(line))
    if (existing) existing.quantity += line.quantity
    else next.push({ ...line })
  }
  return next
}
