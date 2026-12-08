import { expect, test } from "@playwright/test"
import { firstInStockProduct, rupiahToNumber } from "../support"

test.describe("Cart drawer", () => {
  test("add, change quantity, persist across reload and remove", async ({ page }) => {
    const product = await firstInStockProduct(page)
    await page.goto(`/produk/${product.slug}`)
    await page.getByRole("button", { name: "Tambah ke Keranjang" }).click()

    const drawer = page.getByRole("dialog", { name: "Keranjang Belanja" })
    await expect(drawer).toBeVisible()
    await expect(drawer.getByRole("link", { name: product.title })).toBeVisible()

    await drawer.getByRole("button", { name: /^Tambah jumlah / }).click()
    await expect(drawer).toContainText(`Rp ${(product.price * 2).toLocaleString("id-ID")}`)

    await page.reload()
    await page.getByRole("button", { name: /Buka keranjang belanja, 2 item|Keranjang belanja, 2 item/ }).first().click()
    await expect(drawer.getByRole("link", { name: product.title })).toBeVisible()

    await drawer.getByRole("button", { name: /^Hapus / }).click()
    await expect(drawer).toContainText("Keranjang Belanja Masih Kosong")
  })

  test("Escape closes the drawer", async ({ page }) => {
    const product = await firstInStockProduct(page)
    await page.goto(`/produk/${product.slug}`)
    await page.getByRole("button", { name: "Tambah ke Keranjang" }).click()
    const drawer = page.getByRole("dialog", { name: "Keranjang Belanja" })
    await expect(drawer).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
  })

  test("free-shipping progress reflects the subtotal", async ({ page }) => {
    const product = await firstInStockProduct(page)
    await page.goto(`/produk/${product.slug}`)
    await page.getByRole("button", { name: "Tambah ke Keranjang" }).click()
    const drawer = page.getByRole("dialog", { name: "Keranjang Belanja" })
    const text = (await drawer.textContent()) ?? ""
    const unlocked = /Gratis Ongkir/i.test(text) && !/Tambah\s+Rp/.test(text)
    if (!unlocked) {
      const remaining = rupiahToNumber(text.match(/Tambah\s+(Rp\s?[\d.]+)/)?.[1] ?? "0")
      expect(remaining).toBeGreaterThan(0)
    }
  })
})

test.describe("Cart refresh after reload", () => {
  test("edits made while the stored cart is being re-synced are not reverted", async ({ page }) => {
    const product = await firstInStockProduct(page)
    await page.goto(`/produk/${product.slug}`)
    await page.getByRole("button", { name: "Tambah ke Keranjang" }).click()
    const drawer = page.getByRole("dialog", { name: "Keranjang Belanja" })
    await expect(drawer.getByRole("link", { name: product.title })).toBeVisible()

    // Hold the catalog re-sync that runs on load, so the user acts before it returns.
    let release: () => void = () => {}
    const held = new Promise<void>((r) => (release = r))
    let heldRequests = 0
    await page.route(`**/api/store/interdispo/products/${product.slug}*`, async (route) => {
      heldRequests += 1
      await held
      await route.continue()
    })

    await page.reload()
    await page.getByRole("button", { name: /Buka keranjang belanja, 1 item|Keranjang belanja, 1 item/ }).first().click()
    await drawer.getByRole("button", { name: /^Hapus / }).click()
    await expect(drawer).toContainText("Keranjang Belanja Masih Kosong")
    expect(heldRequests, "the on-load cart re-sync request must be in flight").toBeGreaterThan(0)

    release()
    await page.waitForLoadState("networkidle")
    await page.waitForTimeout(500)
    await expect(drawer).toContainText("Keranjang Belanja Masih Kosong")
  })
})
