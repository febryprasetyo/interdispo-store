import { expect, test } from "@playwright/test"
import { firstInStockProduct } from "../support"

test.describe("Checkout guards (no order is created)", () => {
  test("empty checkout form shows every validation error and sends nothing", async ({ page }) => {
    const product = await firstInStockProduct(page)
    await page.goto(`/produk/${product.slug}`)
    await page.getByRole("button", { name: "Tambah ke Keranjang" }).click()
    await page.getByRole("link", { name: "Lanjut ke Checkout" }).click()
    await expect(page.getByRole("heading", { name: "Checkout Pesanan" })).toBeVisible()

    const completeCalls: string[] = []
    page.on("request", (req) => {
      if (req.url().includes("/checkout/complete")) completeCalls.push(req.url())
    })
    await page.getByRole("button", { name: "Bayar Sekarang" }).click()

    for (const message of [
      "Masukkan nama lengkap penerima.",
      "Masukkan nomor WhatsApp aktif (min. 9 digit).",
      "Masukkan alamat email yang valid untuk invoice.",
      "Anda wajib menyetujui syarat & kebijakan video unboxing paket.",
    ]) {
      await expect(page.getByText(message)).toBeVisible()
    }
    expect(completeCalls).toEqual([])
  })

  test("checkout with an empty cart does not offer payment", async ({ page }) => {
    await page.goto("/checkout")
    await expect(page.getByRole("button", { name: "Bayar Sekarang" })).toHaveCount(0)
  })
})

test.describe("Order tracking", () => {
  test("unknown order number shows a clear message", async ({ page }) => {
    await page.goto("/lacak-pesanan")
    await page.getByRole("textbox", { name: "Nomor Pesanan *" }).fill("IDP-20000101-0000")
    await page.getByRole("textbox", { name: "No. WhatsApp atau Email Pemesan" }).fill("087834928999")
    await page.getByRole("button", { name: "Lacak Pesanan" }).click()
    await expect(page.getByText(/tidak ditemukan|tidak cocok|tidak valid/i).first()).toBeVisible()
  })
})
