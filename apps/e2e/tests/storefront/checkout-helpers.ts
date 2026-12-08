import { expect, type Page } from "@playwright/test"

export interface GuestContact {
  name: string
  phone: string
  email: string
}

async function pickRegion(page: Page, label: string, query: string, option: RegExp) {
  const box = page.getByRole("combobox", { name: label })
  await expect(box).toBeEnabled()
  await box.fill(query)
  const listbox = page.locator(`#${await box.getAttribute("aria-controls")}`)
  await listbox.getByRole("button", { name: option }).first().click()
}

/** Fills the guest checkout form (Jakarta Timur address, first courier, QRIS) and submits it. */
export async function submitGuestCheckout(page: Page, contact: GuestContact): Promise<{ paymentUrl: string; displayId: string }> {
  await page.getByRole("textbox", { name: "Nama Lengkap Penerima *" }).fill(contact.name)
  await page.getByRole("textbox", { name: "No. WhatsApp Aktif *" }).fill(contact.phone)
  await page.getByRole("textbox", { name: "Email (Invoice & Link Bayar) *" }).fill(contact.email)
  await pickRegion(page, "1. Provinsi *", "DKI", /DKI Jakarta/i)
  await pickRegion(page, "2. Kota / Kabupaten *", "Jakarta Timur", /Jakarta Timur/i)
  await pickRegion(page, "3. Kecamatan *", "Cakung", /Cakung/i)
  await pickRegion(page, "4. Kode Pos Tujuan *", "1", /\d{5}/)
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
  const paymentUrl = page.url()
  return { paymentUrl, displayId: decodeURIComponent(new URL(paymentUrl).pathname.split("/").pop() as string) }
}

/** Cancels a guest order unless it is already cancelled (cleanup for @write specs). */
export async function cancelGuestOrder(page: Page, displayId: string, token: string): Promise<void> {
  const id = encodeURIComponent(displayId)
  const res = await page.request.get(`/api/store/interdispo/guest-orders/${id}?token=${encodeURIComponent(token)}`)
  const order = res.ok() ? ((await res.json()) as { status: string }) : null
  if (order && !/cancel/.test(order.status)) {
    await page.request.post(`/api/store/interdispo/guest-orders/${id}/cancel`, { data: { token } })
  }
}
