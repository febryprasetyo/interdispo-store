import { beforeEach, describe, expect, it, vi } from "vitest"
import type { CartItem } from "@/context/CartContext"
import { cartLineKey, checkoutLinePayload, findLineVariant } from "@/lib/cart/cart-line"
import { mergeRestoredItems } from "@/lib/cart/order-cart-backup"

const getProductBySlug = vi.fn()
vi.mock("@/lib/api/client", () => ({ storefrontApi: { getProductBySlug: (slug: string) => getProductBySlug(slug) } }))

import { mergeRefreshedCart, refreshCartItems } from "@/lib/cart/refresh-cart"

// A product whose three variants have no SKU (Admin "Varian Tanpa SKU").
const syringe = {
  id: "prod_syr",
  slug: "syringe",
  sku: "",
  variantId: "var_1",
  price: 47500,
  stock: 30,
  variants: [
    { id: "var_1", label: "1 ml", sku: "", price: 47500, stock: 10 },
    { id: "var_3", label: "3 ml", sku: "", price: 52000, stock: 10 },
    { id: "var_5", label: "5 ml", sku: "", price: 76000, stock: 10 },
  ],
}
const line = (variantId: string | undefined, quantity = 1, sku = ""): CartItem =>
  ({ product: syringe, sku, variantId, unitPrice: 1, quantity }) as unknown as CartItem

describe("cart line identity", () => {
  it("uses the SKU, then the variant id, then the product id", () => {
    expect(cartLineKey({ sku: "IDP-1", variantId: "var_1", product: { id: "p" } })).toBe("IDP-1")
    expect(cartLineKey({ sku: "", variantId: "var_3", product: { id: "p" } })).toBe("variant:var_3")
    expect(cartLineKey({ sku: "", product: { id: "p" } })).toBe("product:p")
  })

  it("finds the variant by id when SKUs are empty, never by an empty SKU", () => {
    expect(findLineVariant(syringe, { sku: "", variantId: "var_5" })?.label).toBe("5 ml")
    expect(findLineVariant(syringe, { sku: "" })).toBeUndefined()
    expect(findLineVariant({ variants: [{ id: "a", label: "A", sku: "X", price: 1, stock: 1 }] }, { sku: "X" })?.id).toBe("a")
  })

  it("never sends an empty SKU to checkout", () => {
    expect(checkoutLinePayload({ sku: "", variantId: "var_3", quantity: 2 })).toEqual({ variantId: "var_3", quantity: 2 })
    expect(checkoutLinePayload({ sku: "IDP-1", quantity: 1 })).toEqual({ sku: "IDP-1", quantity: 1 })
  })

  it("keeps two SKU-less variants as separate lines when restoring", () => {
    const merged = mergeRestoredItems([line("var_1")], [line("var_3", 2), line("var_1", 1)])
    expect(merged.map((i) => [i.variantId, i.quantity])).toEqual([["var_1", 2], ["var_3", 2]])
  })

  it("re-sync keeps SKU-less variant lines apart and drops only the vanished one", () => {
    const snapshot = [line("var_1"), line("var_3")]
    const fresh = [line("var_1")]
    expect(mergeRefreshedCart(snapshot, snapshot, fresh).map((i) => i.variantId)).toEqual(["var_1"])
  })
})

describe("refreshCartItems with variants without SKU", () => {
  beforeEach(() => getProductBySlug.mockReset())

  it("matches lines by variant id and takes the live variant price", async () => {
    getProductBySlug.mockResolvedValue({ product: { ...syringe, variants: syringe.variants.map((v) => ({ ...v, price: v.price + 100 })) } })
    const { items, removed } = await refreshCartItems([line("var_3"), line("var_5")])
    expect(removed).toBe(0)
    expect(items.map((i) => [i.variantId, i.unitPrice])).toEqual([["var_3", 52100], ["var_5", 76100]])
  })

  it("drops a stored line that has neither SKU nor a variant that still exists", async () => {
    getProductBySlug.mockResolvedValue({ product: syringe })
    const { items, removed } = await refreshCartItems([line(undefined), line("var_gone")])
    expect(items).toEqual([])
    expect(removed).toBe(2)
  })
})
