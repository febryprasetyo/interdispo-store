import { expect, test } from "@playwright/test"

/**
 * QA A8 (read-only): the storefront promises "100% Produk Medis Resmi AKD/AKL Kemenkes RI", so every
 * published product needs a well-formed permit number, and the product page must show that exact number
 * under "Nomor Izin Edar". Cross-checking against Master AKD needs the DB: infra/scripts/check-akd-compliance.sql.
 */
const PERMIT = /^(AKD|AKL)\s?\d{11}$/

interface ApiProduct {
  slug: string
  metadata?: { nie_akd_akl?: string | null }
}

test.describe("Medical permit numbers (AKD/AKL)", () => {
  test.skip(({ isMobile }) => isMobile, "Catalog-wide check runs once")

  test("every published product has a valid permit number", async ({ request }) => {
    const res = await request.get("/api/store/interdispo/products?limit=100")
    expect(res.ok()).toBeTruthy()
    const { products } = (await res.json()) as { products: ApiProduct[] }
    const invalid = products
      .filter((p) => !PERMIT.test((p.metadata?.nie_akd_akl ?? "").trim()))
      .map((p) => `${p.slug}: ${p.metadata?.nie_akd_akl ?? "(none)"}`)
    expect(invalid, "products without a valid AKD/AKL number").toEqual([])
  })

  test("product pages show the same permit number as the catalog", async ({ page, request }) => {
    const res = await request.get("/api/store/interdispo/products?limit=100")
    const { products } = (await res.json()) as { products: ApiProduct[] }
    const withPermit = products.filter((p) => PERMIT.test((p.metadata?.nie_akd_akl ?? "").trim())).slice(0, 5)
    for (const product of withPermit) {
      await page.goto(`/produk/${product.slug}`)
      const row = page.locator("tr, div, dl", { hasText: "Nomor Izin Edar (Kemenkes RI)" }).last()
      await expect(row, product.slug).toContainText(product.metadata!.nie_akd_akl!.trim())
    }
  })
})
