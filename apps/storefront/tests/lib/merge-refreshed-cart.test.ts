import { describe, expect, it } from "vitest"
import type { CartItem } from "@/context/CartContext"
import { mergeRefreshedCart } from "@/lib/cart/refresh-cart"

const line = (sku: string, quantity: number, unitPrice = 1000, title = `Produk ${sku}`): CartItem =>
  ({ sku, quantity, unitPrice, product: { slug: sku.toLowerCase(), title } }) as unknown as CartItem

describe("mergeRefreshedCart", () => {
  const snapshot = [line("A", 1), line("B", 2), line("C", 1)]
  const fresh = [line("A", 1, 1200, "Produk A baru"), line("B", 2, 900)] // C left the catalog

  it("keeps a removal made while the re-sync was running", () => {
    const current = [line("B", 2), line("C", 1)] // user removed A
    expect(mergeRefreshedCart(current, snapshot, fresh).map((i) => i.sku)).toEqual(["B"])
  })

  it("keeps the current quantity but takes the live price and product", () => {
    const merged = mergeRefreshedCart([line("A", 5)], snapshot, fresh)
    expect(merged).toEqual([expect.objectContaining({ sku: "A", quantity: 5, unitPrice: 1200 })])
    expect(merged[0].product.title).toBe("Produk A baru")
  })

  it("keeps items added after the snapshot and drops lines that vanished", () => {
    const current = [...snapshot, line("D", 3)]
    expect(mergeRefreshedCart(current, snapshot, fresh).map((i) => i.sku)).toEqual(["A", "B", "D"])
  })
})
