import { beforeEach, describe, expect, it } from "vitest"
import type { CartItem } from "@/context/CartContext"
import {
  ORDER_CART_BACKUP_KEY,
  clearOrderCartBackup,
  mergeRestoredItems,
  saveOrderCartBackup,
  takeOrderCartBackup,
} from "@/lib/cart/order-cart-backup"

const line = (sku: string, quantity: number): CartItem =>
  ({ sku, quantity, unitPrice: 1000, product: { slug: sku.toLowerCase(), title: sku } }) as unknown as CartItem

describe("order cart backup", () => {
  beforeEach(() => window.localStorage.clear())

  it("returns the saved lines once, only for the same order", () => {
    saveOrderCartBackup("IDP-1", [line("A", 2)])
    expect(takeOrderCartBackup("IDP-2")).toBeNull()
    expect(takeOrderCartBackup("IDP-1")).toEqual([expect.objectContaining({ sku: "A", quantity: 2 })])
    expect(takeOrderCartBackup("IDP-1")).toBeNull()
  })

  it("clears and tolerates corrupt storage", () => {
    saveOrderCartBackup("IDP-1", [line("A", 1)])
    clearOrderCartBackup()
    expect(takeOrderCartBackup("IDP-1")).toBeNull()
    window.localStorage.setItem(ORDER_CART_BACKUP_KEY, "{not json")
    expect(takeOrderCartBackup("IDP-1")).toBeNull()
  })

  it("merges restored lines into the current cart by SKU", () => {
    const current = [line("A", 1)]
    const merged = mergeRestoredItems(current, [line("A", 2), line("B", 1)])
    expect(merged.map((i) => [i.sku, i.quantity])).toEqual([["A", 3], ["B", 1]])
    expect(current[0].quantity).toBe(1)
  })
})
