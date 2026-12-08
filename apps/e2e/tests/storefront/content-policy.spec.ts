import { expect, test } from "@playwright/test"

/**
 * AGENTS.md: the old product-category acronym must not appear anywhere users can see it,
 * including CMS/catalog data that `git grep` cannot check.
 */
const BANNED = /b[m]hp/i

test.describe("Content policy on rendered pages", () => {
  test("no old category acronym in titles, meta or visible text", async ({ page }) => {
    const res = await page.request.get("/api/store/interdispo/products?limit=100")
    const products = ((await res.json()) as { products: Array<{ slug: string; title: string }> }).products
    const offendingProducts = products.filter((p) => BANNED.test(JSON.stringify(p))).map((p) => p.slug)

    const offendingPages: string[] = []
    for (const path of ["/", "/katalog", "/edukasi", "/lokasi-toko", "/lacak-pesanan"]) {
      await page.goto(path)
      const text = [await page.title(), await page.locator("meta[name='description']").getAttribute("content"), await page.locator("body").innerText()].join("\n")
      if (BANNED.test(text)) offendingPages.push(path)
    }

    expect({ offendingProducts, offendingPages }).toEqual({ offendingProducts: [], offendingPages: [] })
  })
})
