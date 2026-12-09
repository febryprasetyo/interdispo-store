import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const nav = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  pathname: "/katalog",
  push: vi.fn(),
}))

const api = vi.hoisted(() => ({
  getProducts: vi.fn(),
  getCategories: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useSearchParams: () => nav.searchParams,
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: nav.push, replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
}))

vi.mock("@/lib/api/client", () => ({ storefrontApi: api }))

vi.mock("@/context/CmsContactContext", () => ({
  useWhatsAppHref: () => "https://wa.me/6287834928999",
}))

vi.mock("@/context/StoreSettingsContext", () => ({
  useStoreSettings: () => ({
    branding: { storeName: "Interdispo", defaultSeoDescription: "Katalog alat kesehatan" },
  }),
}))

vi.mock("@/context/CartContext", () => ({
  useCart: () => ({ addItem: vi.fn(), openDrawer: vi.fn() }),
}))

import { CatalogClient } from "@/components/catalog/CatalogClient"
import type { Category, Product } from "@/lib/api/types"

const category = {
  id: "cat_1",
  slug: "masker",
  name: "Masker Medis",
  description: "Masker sekali pakai",
  skuCount: 1,
  variantCount: 1,
} as unknown as Category

const product = {
  id: "prod_1",
  slug: "masker-3-ply",
  title: "Masker Medis 3 Ply Earloop",
  shortName: "Masker 3 Ply",
  price: 25000,
  stock: 12,
  images: [],
  categorySlug: "masker",
  categoryName: "Masker Medis",
  metadata: { nie_akd_akl: "AKD 123", kemasan_unit: "Box 50" },
} as unknown as Product

describe("CatalogClient initial server data", () => {
  beforeEach(() => {
    nav.searchParams = new URLSearchParams()
    nav.pathname = "/katalog"
    nav.push.mockReset()
    api.getProducts.mockReset()
    api.getCategories.mockReset()
  })

  it("renders initial products immediately without a client fetch", () => {
    render(<CatalogClient initialCategories={[category]} initialProducts={[product]} />)
    expect(screen.getByText("Masker Medis 3 Ply Earloop")).toBeInTheDocument()
    expect(api.getProducts).not.toHaveBeenCalled()
    expect(api.getCategories).not.toHaveBeenCalled()
  })

  it("uses the categorySlug prop as the active category", () => {
    nav.pathname = "/katalog/masker"
    render(
      <CatalogClient categorySlug="masker" initialCategories={[category]} initialProducts={[product]} />
    )
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Masker Medis")
  })

  it("clearing the category navigates to /katalog keeping other params", async () => {
    nav.pathname = "/katalog/masker"
    nav.searchParams = new URLSearchParams("sort=price-asc&q=masker")
    render(
      <CatalogClient categorySlug="masker" initialCategories={[category]} initialProducts={[product]} />
    )
    await userEvent.click(screen.getByRole("button", { name: /kategori: masker medis/i }))
    expect(nav.push).toHaveBeenCalledWith("/katalog?sort=price-asc&q=masker", { scroll: false })
  })

  it("composes rapid filter changes on the pending target and shows them immediately", async () => {
    const { container } = render(
      <CatalogClient initialCategories={[category]} initialProducts={[product]} />
    )
    const desktop = container.querySelector('aside[aria-label="Filter Katalog"]') as HTMLElement
    const akd = within(desktop).getByRole("radio", { name: /AKD/ })
    await userEvent.click(akd)
    // URL not committed yet (router.push is mocked): the radio already reflects the choice.
    expect(akd).toBeChecked()

    const stock = within(desktop).getByRole("checkbox", { name: /hanya stok tersedia/i })
    await userEvent.click(stock)
    expect(stock).toBeChecked()

    expect(nav.push).toHaveBeenNthCalledWith(1, "/katalog?izin=akd", { scroll: false })
    expect(nav.push).toHaveBeenNthCalledWith(2, "/katalog?izin=akd&inStock=true", { scroll: false })
  })

  it("drops the pending target when the committed URL changes elsewhere (back/forward)", async () => {
    const { container, rerender } = render(
      <CatalogClient initialCategories={[category]} initialProducts={[product]} />
    )
    const desktop = () => container.querySelector('aside[aria-label="Filter Katalog"]') as HTMLElement
    await userEvent.click(within(desktop()).getByRole("radio", { name: /AKD/ }))
    expect(within(desktop()).getByRole("radio", { name: /AKD/ })).toBeChecked()

    nav.searchParams = new URLSearchParams("inStock=true")
    rerender(<CatalogClient initialCategories={[category]} initialProducts={[product]} />)

    expect(within(desktop()).getByRole("radio", { name: /AKD/ })).not.toBeChecked()
    expect(within(desktop()).getByRole("checkbox", { name: /hanya stok tersedia/i })).toBeChecked()
    await userEvent.click(within(desktop()).getByRole("radio", { name: /AKL/ }))
    expect(nav.push).toHaveBeenLastCalledWith("/katalog?inStock=true&izin=akl", { scroll: false })
  })
})
