import { computeExpirePoints } from "../../src/lib/loyalty/expiry-service"
import { isDeliverableEmail, isWithinSendHours } from "../../src/lib/loyalty/reminder-service"
import { buildPointsExpiringEmail, buildPointsExpiringWhatsApp } from "../../src/lib/loyalty/reminder-templates"

describe("Poin Dispo expiry helpers", () => {
  test("computeExpirePoints caps at the active balance and never goes below 0", () => {
    expect(computeExpirePoints(40, 70)).toBe(40)
    expect(computeExpirePoints(40, 25)).toBe(25)
    expect(computeExpirePoints(40, -10)).toBe(0)
  })

  test("send hours follow Asia/Jakarta (08:00 to 20:00)", () => {
    expect(isWithinSendHours(new Date("2026-12-09T01:00:00Z"))).toBe(true) // 08:00 WIB
    expect(isWithinSendHours(new Date("2026-12-09T12:59:00Z"))).toBe(true) // 19:59 WIB
    expect(isWithinSendHours(new Date("2026-12-09T13:00:00Z"))).toBe(false) // 20:00 WIB
    expect(isWithinSendHours(new Date("2026-12-08T23:30:00Z"))).toBe(false) // 06:30 WIB
  })

  test("undeliverable addresses are skipped", () => {
    expect(isDeliverableEmail("rina@gmail.com")).toBe(true)
    expect(isDeliverableEmail("dihapus+cus_1@anonim.invalid")).toBe(false)
    expect(isDeliverableEmail("tanpa-at")).toBe(false)
    expect(isDeliverableEmail(null)).toBe(false)
  })

  test("templates state points, Rupiah value, WIB date and the account link", () => {
    const ctx = {
      customerName: "Rina <b>",
      points: 1250,
      pointValueRupiah: 100,
      expiresAt: "2026-12-23T17:30:00Z", // 24 Desember 2026 WIB
      storefrontPublicUrl: "https://toko.test/",
    }
    const email = buildPointsExpiringEmail(ctx)
    expect(email.subject).toBe("[Interdispo] 1.250 Poin Dispo Anda hangus pada 24 Desember 2026")
    expect(email.html).toContain("Rina &lt;b&gt;")
    expect(email.text).toContain("Rp 125.000")
    expect(email.text).toContain("https://toko.test/akun?tab=poin")
    const wa = buildPointsExpiringWhatsApp(ctx)
    expect(wa.textBody).toContain("*1.250 Poin Dispo*")
    expect(wa.textBody).toContain("24 Desember 2026")
  })
})
