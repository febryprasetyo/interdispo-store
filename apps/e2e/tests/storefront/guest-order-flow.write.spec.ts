import { expect, test, type BrowserContext, type Page } from "@playwright/test"
import { ALLOW_WRITES, firstInStockProduct } from "../support"

/**
 * @write — creates ONE real order on the target stack (Midtrans sandbox charge, e-mail/WA attempts
 * to non-deliverable test contacts) and always cancels it at the end so no stock stays reserved.
 * Runs only with E2E_ALLOW_WRITES=1, on desktop Chromium.
 *
 * The buyer's own browser (shared `buyer` context) keeps the pending-order pointer in localStorage,
 * which is what enables "Batalkan & Kembalikan Cart"; magic-link checks use fresh contexts.
 */
test.describe.configure({ mode: "serial" })
test.skip(!ALLOW_WRITES, "Write flows disabled (set E2E_ALLOW_WRITES=1)")
test.skip(({ browserName, isMobile }) => browserName !== "chromium" || Boolean(isMobile), "One order per run")

const runId = Date.now().toString(36)
const contact = { name: "Pembeli Uji E2E", phone: "081100000000", email: `e2e+${runId}@example.com` }

let buyer: BrowserContext
let page: Page
let paymentUrl = ""
let displayId = ""
const token = () => new URL(paymentUrl).searchParams.get("token") ?? ""

async function pickRegion(label: string, query: string, option: RegExp) {
  const box = page.getByRole("combobox", { name: label })
  await expect(box).toBeEnabled()
  await box.fill(query)
  const listbox = page.locator(`#${await box.getAttribute("aria-controls")}`)
  await listbox.getByRole("button", { name: option }).first().click()
}

async function guestOrder() {
  const res = await page.request.get(
    `/api/store/interdispo/guest-orders/${encodeURIComponent(displayId)}?token=${encodeURIComponent(token())}`
  )
  expect(res.ok()).toBeTruthy()
  return (await res.json()) as { status: string; active_attempt: { channel: string } | null }
}

test.beforeAll(async ({ browser }) => {
  buyer = await browser.newContext()
  page = await buyer.newPage()
})

test.afterAll(async () => {
  // Safety net: never leave a pending order (and its stock reservation) behind on the target stack.
  if (paymentUrl) {
    const order = await guestOrder().catch(() => null)
    if (order && !/cancel/.test(order.status)) {
      await page.request.post(`/api/store/interdispo/guest-orders/${encodeURIComponent(displayId)}/cancel`, {
        data: { token: token() },
      })
    }
  }
  await buyer?.close()
})

test("@write guest checkout reaches the payment page with QRIS instructions", async () => {
  const product = await firstInStockProduct(page)
  await page.goto(`/produk/${product.slug}`)
  await page.getByRole("button", { name: "Tambah ke Keranjang" }).click()
  await page.getByRole("link", { name: "Lanjut ke Checkout" }).click()

  await page.getByRole("textbox", { name: "Nama Lengkap Penerima *" }).fill(contact.name)
  await page.getByRole("textbox", { name: "No. WhatsApp Aktif *" }).fill(contact.phone)
  await page.getByRole("textbox", { name: "Email (Invoice & Link Bayar) *" }).fill(contact.email)
  await pickRegion("1. Provinsi *", "DKI", /DKI Jakarta/i)
  await pickRegion("2. Kota / Kabupaten *", "Jakarta Timur", /Jakarta Timur/i)
  await pickRegion("3. Kecamatan *", "Cakung", /Cakung/i)
  await pickRegion("4. Kode Pos Tujuan *", "1", /\d{5}/)
  await page.getByRole("textbox", { name: "Alamat Lengkap & Patokan *" }).fill("Jl. Uji Otomatis No. 1, patokan gerbang E2E")

  // Live Biteship rates load after the area is chosen; pick the first courier explicitly.
  const couriers = page.getByRole("radiogroup", { name: "Pilihan Kurir Pengiriman" })
  await expect(couriers.getByRole("radio").first()).toBeVisible({ timeout: 30_000 })
  await couriers.getByRole("radio").first().click()
  await expect(couriers.getByRole("radio").first()).toBeChecked()
  await page.getByRole("checkbox", { name: /Saya menyetujui Syarat & Ketentuan/ }).check()
  await expect(page.getByRole("radio", { name: /QRIS/ })).toBeChecked()

  await page.getByRole("button", { name: "Bayar Sekarang" }).click()
  await page.waitForURL(/\/checkout\/payment\/[^/?]+\?token=/, { timeout: 30_000 })
  paymentUrl = page.url()
  displayId = decodeURIComponent(new URL(paymentUrl).pathname.split("/").pop() as string)

  await expect(page.getByRole("heading", { name: "Selesaikan Pembayaran Sesuai Instruksi" })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText(`#${displayId}`).first()).toBeVisible()
  expect((await guestOrder()).active_attempt?.channel).toBe("qris")
})

test("@write magic link reopens the same order in a fresh browser (no new order)", async ({ browser }) => {
  test.skip(!paymentUrl, "previous step did not create an order")
  const context = await browser.newContext()
  const other = await context.newPage()
  await other.goto(paymentUrl)
  await expect(other.getByText(`#${displayId}`).first()).toBeVisible()
  await expect(other.getByRole("heading", { name: "Selesaikan Pembayaran Sesuai Instruksi" })).toBeVisible()
  // Only the buyer's own browser may restore its cart.
  await expect(other.getByRole("button", { name: "Batalkan & Kembalikan Cart" })).toHaveCount(0)
  await context.close()
})

test("@write without the token the payment page does not reveal the order", async ({ browser }) => {
  test.skip(!paymentUrl, "previous step did not create an order")
  const context = await browser.newContext()
  const other = await context.newPage()
  const url = new URL(paymentUrl)
  url.search = ""
  await other.goto(url.toString())
  await expect(other.getByRole("heading", { name: "Selesaikan Pembayaran Sesuai Instruksi" })).toHaveCount(0)
  await context.close()
})

test("@write leaving the payment page shows the recovery banner with a link back", async () => {
  test.skip(!paymentUrl, "previous step did not create an order")
  await page.goto("/")
  const banner = page.getByRole("status").filter({ hasText: `#${displayId}` })
  await expect(banner).toBeVisible()
  await banner.getByRole("link", { name: /Lanjutkan Pembayaran/ }).click()
  await expect(page).toHaveURL(new RegExp(`/checkout/payment/${displayId}`))
})

test("@write change payment method QRIS -> BCA VA replaces the active attempt", async () => {
  test.skip(!paymentUrl, "previous step did not create an order")
  await page.goto(paymentUrl)
  await page.getByRole("button", { name: "Ganti Metode Pembayaran" }).click()
  await expect(page.getByRole("heading", { name: "Pilih Metode Pembayaran Anda" })).toBeVisible()
  const methods = page.getByRole("radiogroup", { name: "Metode Pembayaran" })
  await methods.getByRole("button", { name: /Virtual Account/ }).click() // groups are collapsible
  const bca = methods.getByRole("radio", { name: /BCA/ }).first()
  await bca.click()
  await expect(bca).toHaveAttribute("aria-checked", "true")
  await page.getByRole("button", { name: "Tampilkan Instruksi Pembayaran" }).click()
  await expect(page.getByRole("heading", { name: "Selesaikan Pembayaran Sesuai Instruksi" })).toBeVisible({ timeout: 30_000 })
  await expect.poll(async () => (await guestOrder()).active_attempt?.channel, { timeout: 20_000 }).toBe("va_bca")
})

test("@write cancel & restore cart cancels the order and returns the items", async () => {
  test.skip(!paymentUrl, "previous step did not create an order")
  await page.goto(paymentUrl)
  await page.getByRole("button", { name: "Ganti Metode Pembayaran" }).click()
  await page.getByRole("button", { name: "Batalkan & Kembalikan Cart" }).click()
  const confirm = page.getByRole("dialog")
  if (await confirm.isVisible().catch(() => false)) {
    await confirm.getByRole("button", { name: /Ya|Batalkan/ }).last().click()
  }
  await expect.poll(async () => (await guestOrder()).status, { timeout: 30_000 }).toMatch(/cancel/)
  await expect(page.getByRole("button", { name: /keranjang belanja, [1-9]\d* item/i }).first()).toBeVisible()
})
