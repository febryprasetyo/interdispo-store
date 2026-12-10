import { trustPillarSummary } from "../../src/admin/components/cms/trust-pillars/trust-pillars-summary"
import { heroSlideSummary } from "../../src/admin/components/cms/hero-slider/hero-slider-summary"
import { utilityItemSummary } from "../../src/admin/components/cms/top-utility-bar/top-utility-bar-summary"
import {
  faqSummary,
  guaranteeSummary,
  sameDayRuleSummary,
  scheduleSummary,
} from "../../src/admin/components/cms/store-location/store-location-summary"

describe("trustPillarSummary", () => {
  it("maps title, one-line description, icon and active", () =>
    expect(trustPillarSummary({ id: "1", title: " Resmi AKD ", description: "100% produk\nterdaftar", iconName: "ShieldCheck", iconBg: "", iconColor: "", isActive: false, sortOrder: 1 }))
      .toEqual({ title: "Resmi AKD", subtitle: "100% produk terdaftar", iconName: "ShieldCheck", active: false }))
})

describe("sameDayRuleSummary", () => {
  it("maps courier and cutoff", () =>
    expect(sameDayRuleSummary({ id: "1", courierLabel: " Kurir Instan: ", prefixText: "", cutoffTime: "16:00 WIB", suffixText: "" }))
      .toEqual({ title: "Kurir Instan:", subtitle: "sebelum 16:00 WIB" }))
  it("returns empty subtitle for empty cutoff", () =>
    expect(sameDayRuleSummary({ id: "1", courierLabel: "A", prefixText: "", cutoffTime: "  ", suffixText: "" }).subtitle).toBe(""))
})

describe("scheduleSummary", () => {
  it("shows hours when open", () =>
    expect(scheduleSummary({ id: "1", dayLabel: "Senin", hoursLabel: "08:00 - 17:00", isClosed: false }))
      .toEqual({ title: "Senin", subtitle: "08:00 - 17:00" }))
  it("shows Tutup when closed", () =>
    expect(scheduleSummary({ id: "1", dayLabel: "Minggu", hoursLabel: "08:00", isClosed: true }).subtitle).toBe("Tutup"))
})

describe("guaranteeSummary", () => {
  it("maps title, one-line description and icon", () =>
    expect(guaranteeSummary({ id: "1", title: " Asli ", description: "Produk\nbersertifikat", iconName: "ShieldCheck", sortOrder: 1 }))
      .toEqual({ title: "Asli", subtitle: "Produk bersertifikat", iconName: "ShieldCheck" }))
})

describe("faqSummary", () => {
  it("uses question as title and collapses multi-line answer", () =>
    expect(faqSummary({ id: "1", question: " Apakah ada garansi? ", answer: "Ya,\n\nada garansi   resmi." }))
      .toEqual({ title: "Apakah ada garansi?", subtitle: "Ya, ada garansi resmi." }))
})

const baseSlide = { id: "1", bgColor: "#fff", dark: false, pill: "", title: " Promo ", desc: "", cta1Label: "", cta1Href: "", cta2Label: "", cta2Href: "", imgSrc: "/a.jpg", imgAlt: "", isActive: true, sortOrder: 1 }

describe("heroSlideSummary", () => {
  it("joins pill and desc with a middle dot", () =>
    expect(heroSlideSummary({ ...baseSlide, pill: "Baru", desc: "Diskon\nbesar" }))
      .toEqual({ title: "Promo", subtitle: "Baru · Diskon besar", imageUrl: "/a.jpg", active: true }))
  it("skips an empty pill", () =>
    expect(heroSlideSummary({ ...baseSlide, desc: "Diskon" }).subtitle).toBe("Diskon"))
  it("trims a whitespace-only image url to empty", () =>
    expect(heroSlideSummary({ ...baseSlide, imgSrc: "   " }).imageUrl).toBe(""))
  it("returns empty subtitle when both are blank and passes inactive", () => {
    const s = heroSlideSummary({ ...baseSlide, isActive: false })
    expect(s.subtitle).toBe("")
    expect(s.active).toBe(false)
  })
})

describe("utilityItemSummary", () => {
  const item = { id: "1", iconName: "Truck", iconColorClass: "text-white", text: " Gratis ongkir ", href: "/promo", visibility: "lg" as const, isActive: true, sortOrder: 1 }
  it("uses href as subtitle", () =>
    expect(utilityItemSummary(item)).toEqual({ title: "Gratis ongkir", subtitle: "/promo", iconName: "Truck", active: true }))
  it("shows Tanpa tautan for null href", () =>
    expect(utilityItemSummary({ ...item, href: null }).subtitle).toBe("Tanpa tautan"))
  it("passes inactive state", () =>
    expect(utilityItemSummary({ ...item, isActive: false }).active).toBe(false))
})
