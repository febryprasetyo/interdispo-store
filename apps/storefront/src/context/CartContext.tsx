"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import type { PaymentChannel, Product, ProductVariant } from "@/lib/data/types"

export interface CartItem {
  product: Product
  variantLabel?: string
  sku: string
  unitPrice: number
  quantity: number
}

export interface PendingOrder {
  displayId: string
  createdAt: string
  expiresAt: string
  grossAmount: number
  subtotal: number
  shippingFee: number
  insuranceFee: number
  courierName: string
  serviceName: string
  customerName: string
  customerPhone: string
  customerEmail: string
  shippingAddress: string
  items: CartItem[]
  status: "awaiting_method" | "pending" | "settlement" | "cancel"
  selectedChannel: PaymentChannel | null
  attemptNo: number
  midtransOrderId: string | null
}

export interface CreatePendingOrderInput {
  customerName: string
  customerPhone: string
  customerEmail: string
  shippingAddress: string
  courierName: string
  serviceName: string
  shippingFee: number
  insuranceFee: number
  items?: CartItem[]
  subtotal?: number
}

interface CartContextValue {
  items: CartItem[]
  totalItems: number
  subtotal: number
  isDrawerOpen: boolean
  openDrawer: () => void
  closeDrawer: () => void
  addItem: (product: Product, quantity?: number, variant?: ProductVariant) => void
  updateQuantity: (sku: string, quantity: number) => void
  removeItem: (sku: string) => void
  clearCart: () => void
  pendingOrder: PendingOrder | null
  createPendingOrder: (input: CreatePendingOrderInput) => PendingOrder
  updatePendingOrder: (patch: Partial<PendingOrder>) => void
  cancelAndRestoreCart: () => void
}

const CART_STORAGE_KEY = "interdispo_storefront_cart_v1"
const PENDING_ORDER_STORAGE_KEY = "interdispo_storefront_pending_order_v1"

const CartContext = createContext<CartContextValue | undefined>(undefined)

function generateDisplayId(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  const rand = String(Math.floor(1000 + Math.random() * 9000))
  return `IDP-${y}${m}${d}-${rand}`
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [pendingOrder, setPendingOrder] = useState<PendingOrder | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const rawCart = window.localStorage.getItem(CART_STORAGE_KEY)
      if (rawCart) {
        const parsed = JSON.parse(rawCart)
        if (Array.isArray(parsed)) {
          setItems(parsed)
        }
      }
      const rawOrder = window.localStorage.getItem(PENDING_ORDER_STORAGE_KEY)
      if (rawOrder) {
        const parsedOrder = JSON.parse(rawOrder)
        if (parsedOrder && typeof parsedOrder.displayId === "string") {
          setPendingOrder(parsedOrder)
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
          JSON.stringify(pendingOrder)
        )
      } else {
        window.localStorage.removeItem(PENDING_ORDER_STORAGE_KEY)
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [pendingOrder, hydrated])

  const openDrawer = useCallback(() => setIsDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), [])

  const addItem = useCallback(
    (product: Product, quantity = 1, variant?: ProductVariant) => {
      if (quantity <= 0) return
      const sku = variant?.sku ?? product.sku
      const unitPrice = variant?.price ?? product.price
      const variantLabel = variant?.label
      const maxStock = variant?.stock ?? product.stock

      setItems((prev) => {
        const existingIndex = prev.findIndex((item) => item.sku === sku)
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
            unitPrice,
            quantity: Math.min(quantity, Math.max(1, maxStock)),
          },
        ]
      })
    },
    []
  )

  const updateQuantity = useCallback((sku: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.sku !== sku)
      }
      return prev.map((item) => {
        if (item.sku !== sku) return item
        const matchedVariant = item.product.variants?.find((v) => v.sku === sku)
        const maxStock = matchedVariant?.stock ?? item.product.stock
        return {
          ...item,
          quantity: Math.min(quantity, Math.max(1, maxStock)),
        }
      })
    })
  }, [])

  const removeItem = useCallback((sku: string) => {
    setItems((prev) => prev.filter((item) => item.sku !== sku))
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  )

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  )

  const createPendingOrder = useCallback(
    (input: CreatePendingOrderInput): PendingOrder => {
      const orderItems = input.items ?? items
      const orderSubtotal =
        input.subtotal ??
        orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
      const now = new Date()
      const expires = new Date(now.getTime() + 2 * 60 * 60 * 1000)

      const order: PendingOrder = {
        displayId: generateDisplayId(),
        createdAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        grossAmount: orderSubtotal + input.shippingFee + input.insuranceFee,
        subtotal: orderSubtotal,
        shippingFee: input.shippingFee,
        insuranceFee: input.insuranceFee,
        courierName: input.courierName,
        serviceName: input.serviceName,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        shippingAddress: input.shippingAddress,
        items: orderItems,
        status: "awaiting_method",
        selectedChannel: null,
        attemptNo: 0,
        midtransOrderId: null,
      }

      setPendingOrder(order)
      setItems([])
      return order
    },
    [items]
  )

  const updatePendingOrder = useCallback((patch: Partial<PendingOrder>) => {
    setPendingOrder((prev) => (prev ? { ...prev, ...patch } : prev))
  }, [])

  const cancelAndRestoreCart = useCallback(() => {
    setPendingOrder((prev) => {
      if (prev && prev.items.length > 0) {
        setItems(prev.items)
      }
      return null
    })
  }, [])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      subtotal,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      pendingOrder,
      createPendingOrder,
      updatePendingOrder,
      cancelAndRestoreCart,
    }),
    [
      items,
      totalItems,
      subtotal,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      pendingOrder,
      createPendingOrder,
      updatePendingOrder,
      cancelAndRestoreCart,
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
