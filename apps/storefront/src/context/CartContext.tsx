"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import type { Product, ProductVariant } from "@/lib/data/types"
import { CART_STORAGE_KEY, CART_STORAGE_KEY_V1, mergeRefreshedCart, refreshCartItems } from "@/lib/cart/refresh-cart"
import { clearOrderCartBackup, mergeRestoredItems } from "@/lib/cart/order-cart-backup"
import { cartLineKey, findLineVariant } from "@/lib/cart/cart-line"
import { onCartReset } from "@/lib/cart/cart-reset"
import { useAccountCartSync } from "@/lib/cart/use-account-cart-sync"

export interface CartItem {
  product: Product
  variantLabel?: string
  sku: string
  /** Medusa variant id; required to order a variant that has no SKU. */
  variantId?: string
  unitPrice: number
  quantity: number
}

/**
 * Lightweight pointer stored in localStorage for guest pending-order recovery.
 * Authoritative order amounts, status, and expiry always come from backend PostgreSQL.
 */
export interface PendingOrderPointer {
  displayId: string
  guestToken: string
}

interface CartContextValue {
  items: CartItem[]
  isHydrated: boolean
  totalItems: number
  subtotal: number
  isDrawerOpen: boolean
  openDrawer: () => void
  closeDrawer: () => void
  addItem: (product: Product, quantity?: number, variant?: ProductVariant) => void
  updateQuantity: (lineKey: string, quantity: number) => void
  removeItem: (lineKey: string) => void
  clearCart: () => void
  /** Puts the lines of a cancelled order back into the cart ("Batalkan & Kembalikan Cart"). */
  restoreItems: (items: CartItem[]) => void
  pendingOrder: PendingOrderPointer | null
  setPendingOrderPointer: (pointer: PendingOrderPointer | null) => void
  clearPendingOrder: () => void
}

const PENDING_ORDER_STORAGE_KEY_V1 = "interdispo_storefront_pending_order_v1"
const PENDING_ORDER_STORAGE_KEY = "interdispo_storefront_pending_order_v2"

const CartContext = createContext<CartContextValue | undefined>(undefined)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [pendingOrder, setPendingOrder] = useState<PendingOrderPointer | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      // v2 = live Medusa products; v1 (mock IDs) is migrated once, then removed.
      const rawCart =
        window.localStorage.getItem(CART_STORAGE_KEY) ??
        window.localStorage.getItem(CART_STORAGE_KEY_V1)
      window.localStorage.removeItem(CART_STORAGE_KEY_V1)
      if (rawCart) {
        const parsed = JSON.parse(rawCart)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed)
          const snapshot = parsed as CartItem[]
          void refreshCartItems(snapshot).then(({ items: fresh, removed }) => {
            // Merge into the current cart: a plain setItems(fresh) reverted edits made while loading.
            setItems((current) => mergeRefreshedCart(current, snapshot, fresh))
            if (removed > 0) {
              console.info(`[cart] ${removed} item tidak lagi tersedia dan dihapus dari keranjang.`)
            }
          })
        }
      }

      // Remove legacy v1 full-snapshot pending order key
      window.localStorage.removeItem(PENDING_ORDER_STORAGE_KEY_V1)
      const rawOrder = window.localStorage.getItem(PENDING_ORDER_STORAGE_KEY)
      if (rawOrder) {
        const parsedOrder = JSON.parse(rawOrder) as Partial<PendingOrderPointer> | null
        if (
          parsedOrder &&
          typeof parsedOrder.displayId === "string" &&
          parsedOrder.displayId.trim() &&
          typeof parsedOrder.guestToken === "string" &&
          parsedOrder.guestToken.trim()
        ) {
          setPendingOrder({
            displayId: parsedOrder.displayId.trim(),
            guestToken: parsedOrder.guestToken.trim(),
          })
        } else {
          window.localStorage.removeItem(PENDING_ORDER_STORAGE_KEY)
        }
      }
    } catch {
      // Ignore corrupted localStorage entries
    } finally {
      setHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      if (pendingOrder) {
        window.localStorage.setItem(
          PENDING_ORDER_STORAGE_KEY,
          JSON.stringify({
            displayId: pendingOrder.displayId,
            guestToken: pendingOrder.guestToken,
          })
        )
      } else {
        window.localStorage.removeItem(PENDING_ORDER_STORAGE_KEY)
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [pendingOrder, hydrated])

  // Logged-in customers: cart is saved on the account and restored on the next login (any device).
  useAccountCartSync(items, setItems, hydrated)

  // Logout (this tab or another) empties the cart and drops the pending-order pointer.
  useEffect(
    () =>
      onCartReset(() => {
        try {
          window.localStorage.setItem(CART_STORAGE_KEY, "[]")
          window.localStorage.removeItem(PENDING_ORDER_STORAGE_KEY)
        } catch {
          // Storage disabled: in-memory state below is still cleared.
        }
        clearOrderCartBackup()
        setItems([])
        setPendingOrder(null)
        setIsDrawerOpen(false)
      }),
    []
  )

  const openDrawer = useCallback(() => setIsDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), [])

  const addItem = useCallback(
    (product: Product, quantity = 1, variant?: ProductVariant) => {
      if (quantity <= 0) return
      const sku = variant ? variant.sku : product.sku
      const variantId = (variant ? variant.id : product.variantId) || undefined
      const key = cartLineKey({ sku, variantId, product })
      const unitPrice = variant?.price ?? product.price
      const variantLabel = variant?.label
      const maxStock = variant?.stock ?? product.stock

      setItems((prev) => {
        const existingIndex = prev.findIndex((item) => cartLineKey(item) === key)
        if (existingIndex > -1) {
          const updated = [...prev]
          const current = updated[existingIndex]
          const nextQty = Math.min(current.quantity + quantity, Math.max(1, maxStock))
          updated[existingIndex] = { ...current, quantity: nextQty }
          return updated
        }
        return [
          ...prev,
          {
            product,
            variantLabel,
            sku,
            ...(variantId ? { variantId } : {}),
            unitPrice,
            quantity: Math.min(quantity, Math.max(1, maxStock)),
          },
        ]
      })
    },
    []
  )

  /** `lineKey` is `cartLineKey(item)`: the SKU, or the variant id for a variant without SKU. */
  const updateQuantity = useCallback((lineKey: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => cartLineKey(item) !== lineKey)
      }
      return prev.map((item) => {
        if (cartLineKey(item) !== lineKey) return item
        const matchedVariant = findLineVariant(item.product, item)
        const maxStock = matchedVariant?.stock ?? item.product.stock
        return {
          ...item,
          quantity: Math.min(quantity, Math.max(1, maxStock)),
        }
      })
    })
  }, [])

  const removeItem = useCallback((lineKey: string) => {
    setItems((prev) => prev.filter((item) => cartLineKey(item) !== lineKey))
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  const restoreItems = useCallback((restored: CartItem[]) => {
    setItems((prev) => mergeRestoredItems(prev, restored))
  }, [])

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  )

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  )

  const setPendingOrderPointer = useCallback((pointer: PendingOrderPointer | null) => {
    setPendingOrder(pointer)
  }, [])

  const clearPendingOrder = useCallback(() => {
    setPendingOrder(null)
    clearOrderCartBackup()
  }, [])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isHydrated: hydrated,
      totalItems,
      subtotal,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      restoreItems,
      pendingOrder,
      setPendingOrderPointer,
      clearPendingOrder,
    }),
    [
      items,
      hydrated,
      totalItems,
      subtotal,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      restoreItems,
      pendingOrder,
      setPendingOrderPointer,
      clearPendingOrder,
    ]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return ctx
}
