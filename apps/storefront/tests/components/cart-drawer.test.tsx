import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useEffect } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Product } from "@/lib/data/types"

vi.mock("@/lib/cart/refresh-cart", () => ({
  CART_STORAGE_KEY: "test_cart_v2",
  CART_STORAGE_KEY_V1: "test_cart_v1",
  refreshCartItems: vi.fn(async (items: unknown[]) => ({ items, removed: 0 })),
}))

vi.mock("@/context/StoreSettingsContext", () => ({
  useStoreSettings: () => ({
    businessRules: { freeShippingThreshold: 500000 },
    policies: {
      cartFreeShippingUnlockedText: "Gratis ongkir aktif",
      cartEmptyDescription: "Belum ada produk",
    },
  }),
}))

// Guest shopper: the account cart sync stays off.
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: null }),
}))

import { CartProvider, useCart } from "@/context/CartContext"
import { CartDrawer } from "@/components/cart/CartDrawer"

const product = {
  id: "prod_1",
  slug: "tensimeter-digital",
  title: "Tensimeter Digital Lengan",
  shortName: "Tensimeter",
  sku: "TNS-01",
  price: 150000,
  stock: 3,
  variants: [],
  metadata: { nie_akd_akl: "AKD 123", kemasan_unit: "Unit" },
} as unknown as Product

function Seed({ quantity }: { quantity: number }) {
  const { addItem, openDrawer } = useCart()
  useEffect(() => {
    addItem(product, quantity)
    openDrawer()
  }, [addItem, openDrawer, quantity])
  return null
}

function renderDrawer(quantity = 1) {
  return render(
    <CartProvider>
      <Seed quantity={quantity} />
      <CartDrawer />
    </CartProvider>
  )
}

describe("CartDrawer", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("shows the item, line total and remaining amount for free shipping", async () => {
    renderDrawer(2)
    const dialog = await screen.findByRole("dialog", { name: "Keranjang Belanja" })
    expect(within(dialog).getByText("Tensimeter Digital Lengan")).toBeInTheDocument()
    expect(within(dialog).getAllByText("Rp 300.000").length).toBeGreaterThan(0)
    expect(dialog).toHaveTextContent("Rp 200.000")
  })

  it("clamps adding to stock and disables the plus button at the limit", async () => {
    const user = userEvent.setup()
    renderDrawer(2)
    const plus = await screen.findByRole("button", { name: "Tambah jumlah Tensimeter" })
    await user.click(plus)
    expect(plus).toBeDisabled()
    expect(screen.getAllByText("Rp 450.000").length).toBeGreaterThan(0)
  })

  it("caps an initial add above stock", async () => {
    renderDrawer(10)
    const plus = await screen.findByRole("button", { name: "Tambah jumlah Tensimeter" })
    expect(plus).toBeDisabled()
    expect(screen.getAllByText("Rp 450.000").length).toBeGreaterThan(0)
    expect(screen.queryByText("Rp 1.500.000")).not.toBeInTheDocument()
  })

  it("removes the item when the quantity drops to zero and shows the empty state", async () => {
    const user = userEvent.setup()
    renderDrawer(1)
    await user.click(await screen.findByRole("button", { name: "Kurangi jumlah Tensimeter" }))
    expect(await screen.findByText("Keranjang Belanja Masih Kosong")).toBeInTheDocument()
  })

  it("removes the item via the delete button", async () => {
    const user = userEvent.setup()
    renderDrawer(2)
    await user.click(await screen.findByRole("button", { name: "Hapus Tensimeter" }))
    expect(screen.queryByText("Tensimeter Digital Lengan")).not.toBeInTheDocument()
  })

  it("closes on Escape and restores body scroll", async () => {
    const user = userEvent.setup()
    renderDrawer(1)
    await screen.findByRole("dialog")
    expect(document.body.style.overflow).toBe("hidden")
    await user.keyboard("{Escape}")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe("")
  })

  it("persists the cart to localStorage", async () => {
    renderDrawer(2)
    await screen.findByRole("dialog")
    await act(async () => {})
    const stored = JSON.parse(window.localStorage.getItem("test_cart_v2") ?? "[]")
    expect(stored).toHaveLength(1)
    expect(stored[0]).toMatchObject({ sku: "TNS-01", quantity: 2 })
  })
})
