import { describe, expect, it } from "vitest"
import { formatRupiah, formatSoldCount } from "@/lib/data/format"
import { buildWhatsAppHref } from "@/lib/whatsapp"

describe("formatRupiah", () => {
  it.each([
    [0, "Rp 0"],
    [1500, "Rp 1.500"],
    [1250000, "Rp 1.250.000"],
    [1999.6, "Rp 2.000"],
  ])("formats %d as %s", (amount, expected) => {
    expect(formatRupiah(amount)).toBe(expected)
  })
})

describe("formatSoldCount", () => {
  it.each([
    [0, "0+"],
    [999, "999+"],
    [1000, "1rb+"],
    [1250, "1,3rb+"],
    [12000, "12rb+"],
  ])("formats %d as %s", (count, expected) => {
    expect(formatSoldCount(count)).toBe(expected)
  })
})

describe("buildWhatsAppHref", () => {
  it("converts a leading 0 into the 62 country code and strips separators", () => {
    expect(buildWhatsAppHref("0878-3492-8999")).toBe("https://wa.me/6287834928999")
  })

  it("keeps a number that already starts with 62", () => {
    expect(buildWhatsAppHref("+62 878 3492 8999")).toBe("https://wa.me/6287834928999")
  })

  it("url-encodes a trimmed prefilled message", () => {
    expect(buildWhatsAppHref("6287834928999", "  Halo, pesanan #IDP-1 & ongkir?  ")).toBe(
      "https://wa.me/6287834928999?text=Halo%2C%20pesanan%20%23IDP-1%20%26%20ongkir%3F"
    )
  })

  it("omits the text param for a blank message", () => {
    expect(buildWhatsAppHref("6287834928999", "   ")).toBe("https://wa.me/6287834928999")
  })
})
