import { expect, test } from "@playwright/test"
import { ALLOW_WRITES } from "../support"
import { cancelGuestOrder, submitGuestCheckout } from "./checkout-helpers"

/**
 * @write — a product whose variants have no SKU (Admin "Varian Tanpa SKU") must still be orderable:
 * two such variants stay separate cart lines and checkout sends their variant ids. Creates one order
 * and cancels it. Skips when the target catalog has no such product.
 */
test.skip(!ALLOW_WRITES, "Write flows disabled (set E2E_ALLOW_WRITES=1)")
test.skip(({ browserName, isMobile }) => browserName !== "chromium" || Boolean(isMobile), "One order per run")

interface ApiVariant {
  id: string
  label: string
  sku: string
  stock: number
}

test("@write two variants without SKU can be added and checked out", async ({ page }) => {
  const res = await page.request.get("/api/store/interdispo/products?limit=100")
  expect(res.ok(), `catalog request failed: ${res.status()}`).toBeTruthy()
  const { products } = (await res.json()) as { products: Array<{ slug: string; variants?: ApiVariant[] }> }
  const target = products
    .map((p) => ({ slug: p.slug, variants: (p.variants ?? []).filter((v) => !v.sku && v.stock >= 2) }))
    .find((p) => p.variants.length >= 2)
  test.skip(!target, "No product with two in-stock variants without SKU in this catalog")
  const [first, second] = target!.variants

  await page.goto(`/produk/${target!.slug}`)
  const picker = page.getByRole("radiogroup", { name: "Pilih varian produk" })
  for (const variant of [first, second]) {
    await picker.getByRole("radio", { name: variant.label }).click()
    await expect(picker.getByRole("radio", { name: variant.label })).toHaveAttribute("aria-checked", "true")
    await page.getByRole("button", { name: "Tambah ke Keranjang" }).click()
    await page.keyboard.press("Escape")
  }

  await page.goto("/checkout")
  const summary = page.locator("ul", { has: page.getByText(first.label) }).filter({ hasText: second.label }).first()
  await expect(summary).toBeVisible()

  const run = Date.now().toString(36)
  const { paymentUrl, displayId } = await submitGuestCheckout(page, {
    name: "Pembeli Uji Varian",
    phone: "081100000001",
    email: `e2e+variant-${run}@example.com`,
  })
  const token = new URL(paymentUrl).searchParams.get("token") ?? ""
  try {
    const order = await page.request.get(`/api/store/interdispo/guest-orders/${encodeURIComponent(displayId)}?token=${encodeURIComponent(token)}`)
    expect(order.ok()).toBeTruthy()
    const body = (await order.json()) as { items: Array<{ quantity: number; variant_title?: string }> }
    expect(body.items).toHaveLength(2)
  } finally {
    await cancelGuestOrder(page, displayId, token)
  }
})
