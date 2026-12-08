import { expect, test } from "@playwright/test"
import { firstInStockProduct, trackPageErrors } from "../support"

test.describe("Guest browsing", () => {
  test("home page renders with navigation and no runtime errors", async ({ page }) => {
    const errors = trackPageErrors(page)
    await page.goto("/")
    await expect(page).toHaveTitle(/Interdispo/i)
    await expect(page.getByRole("link", { name: /Beranda/ }).first()).toBeVisible()
    expect(errors).toEqual([])
  })

  test("catalog search narrows the result list and is reflected in the URL", async ({ page }) => {
    await page.goto("/katalog")
    const search = page.getByRole("searchbox", { name: "Cari produk medis di katalog" })
    await search.fill("masker")
    await search.press("Enter")
    await expect(page).toHaveURL(/[?&]q=masker/)
    const titles = page.getByRole("main").getByRole("heading", { level: 4 })
    // The list re-renders after the URL changes; wait until every visible card matches the query.
    await expect
      .poll(async () => {
        const all = await titles.allTextContents()
        return all.length > 0 && all.every((t) => t.toLowerCase().includes("mask"))
      })
      .toBe(true)
  })

  test("category filter and price sort update the URL and order", async ({ page, isMobile }) => {
    test.skip(isMobile, "Desktop filter panel; mobile uses the filter drawer")
    await page.goto("/katalog")
    await page.getByRole("button", { name: /^Infusi & Injeksi \d+$/ }).click()
    await expect(page).toHaveURL(/[?&]kategori=/)

    await page.getByRole("combobox", { name: "Urutkan:" }).selectOption("price-asc")
    await expect(page).toHaveURL(/[?&]sort=price-asc/)

    const res = await page.request.get(`/api/store/interdispo/products?${new URL(page.url()).searchParams}`)
    const prices = ((await res.json()) as { products: Array<{ price: number }> }).products.map((p) => p.price)
    expect(prices.length).toBeGreaterThan(1)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
  })

  test("product card opens the product detail page", async ({ page }) => {
    const product = await firstInStockProduct(page)
    await page.goto(`/katalog?q=${encodeURIComponent(product.title.split(" ").slice(1, 3).join(" "))}`)
    await page.getByRole("link", { name: `Lihat detail ${product.title}` }).first().click()
    await expect(page).toHaveURL(new RegExp(`/produk/${product.slug}$`))
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(product.title)
    await expect(page.getByRole("button", { name: "Tambah ke Keranjang" })).toBeEnabled()
  })

  test("unknown product slug shows a not-found page instead of crashing", async ({ page }) => {
    const res = await page.goto("/produk/tidak-ada-produk-ini-e2e")
    expect(res?.status()).toBe(404)
  })
})
