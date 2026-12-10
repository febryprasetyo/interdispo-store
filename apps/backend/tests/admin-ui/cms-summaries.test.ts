import { trustPillarSummary } from "../../src/admin/components/cms/trust-pillars/trust-pillars-summary"
import { heroSlideSummary } from "../../src/admin/components/cms/hero-slider/hero-slider-summary"
import { utilityItemSummary } from "../../src/admin/components/cms/top-utility-bar/top-utility-bar-summary"
import { featuredCategorySummary } from "../../src/admin/components/cms/featured-categories/featured-categories-summary"
import { showcaseSummary } from "../../src/admin/components/cms/category-showcases/category-showcases-summary"
import { badgeSummary, marketplaceSummary, navLinkSummary } from "../../src/admin/components/cms/store-settings/store-settings-summary"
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

describe("featuredCategorySummary", () => {
  const item = { id: "1", categorySlug: "wound-care", labelOverride: null, iconName: "Tag", isActive: true, sortOrder: 1 }
  const names = { "wound-care": "Perawatan Luka" }
  it("prefers a trimmed label override and links to /katalog/<slug>", () =>
    expect(featuredCategorySummary({ ...item, labelOverride: " Luka " }, names))
      .toEqual({ title: "Luka", subtitle: "/katalog/wound-care", active: true }))
  it("falls back to the category name when the override is blank", () =>
    expect(featuredCategorySummary({ ...item, labelOverride: "   " }, names).title).toBe("Perawatan Luka"))
  it("falls back to the slug when the name is unknown", () =>
    expect(featuredCategorySummary(item, {}).title).toBe("wound-care"))
  it("passes inactive state", () =>
    expect(featuredCategorySummary({ ...item, isActive: false }, names).active).toBe(false))
})

describe("showcaseSummary", () => {
  const showcase = {
    id: "1", sectionTitle: " Luka ", kiker: "", bannerTitle: "Banner", bannerImage: " /b.jpg ", categorySlug: "wound-care",
    variant: "blue" as const, selectionMode: "auto_category" as const, productIds: [], sourceCategories: [],
    kikerColor: null, titleColor: null, buttonBgColor: null, buttonTextColor: null, isActive: true, sortOrder: 1,
  }
  it("auto mode names the category slug", () =>
    expect(showcaseSummary(showcase)).toEqual({ title: "Luka", subtitle: "Otomatis dari wound-care", imageUrl: "/b.jpg", active: true }))
  it("manual mode counts 0 products", () =>
    expect(showcaseSummary({ ...showcase, selectionMode: "manual" }).subtitle).toBe("0 produk dipilih"))
  it("manual mode counts 4 products", () =>
    expect(showcaseSummary({ ...showcase, selectionMode: "manual", productIds: ["a", "b", "c", "d"] }).subtitle).toBe("4 produk dipilih"))
  it("falls back to the banner title and trims an empty image", () => {
    const s = showcaseSummary({ ...showcase, sectionTitle: " ", bannerImage: " ", isActive: false })
    expect(s.title).toBe("Banner")
    expect(s.imageUrl).toBe("")
    expect(s.active).toBe(false)
  })
})

describe("navLinkSummary", () => {
  const link = { id: "1", label: " Katalog ", href: "/katalog", isActive: true, sortOrder: 1, badge: null, openInNewTab: false }
  it("maps label, href and active", () =>
    expect(navLinkSummary(link)).toEqual({ title: "Katalog", subtitle: "/katalog", active: true }))
  it("appends tab baru when openInNewTab", () =>
    expect(navLinkSummary({ ...link, openInNewTab: true, isActive: false }))
      .toEqual({ title: "Katalog", subtitle: "/katalog · tab baru", active: false }))
})

describe("marketplaceSummary", () => {
  const mp = { id: "1", code: "tokopedia", name: " Tokopedia ", icon_url: " /i.png ", url: " https://t.co/x ", is_active: true, sort_order: 1 }
  it("maps name, url, trimmed icon and active", () =>
    expect(marketplaceSummary(mp)).toEqual({ title: "Tokopedia", subtitle: "https://t.co/x", imageUrl: "/i.png", active: true }))
  it("keeps an empty icon empty", () => expect(marketplaceSummary({ ...mp, icon_url: "" }).imageUrl).toBe(""))
})

describe("badgeSummary", () => {
  const badge = { id: "1", code: "bca", label: " BCA ", icon_url: "/b.png", is_active: false, sort_order: 1 }
  it("maps label, code, icon and active", () =>
    expect(badgeSummary(badge)).toEqual({ title: "BCA", subtitle: "bca", imageUrl: "/b.png", active: false }))
  it("uses an empty image when icon_url is missing", () =>
    expect(badgeSummary({ ...badge, icon_url: undefined }).imageUrl).toBe(""))
})

describe("whitespace-only titles", () => {
  it("faqSummary trims a whitespace-only question to empty", () =>
    expect(faqSummary({ id: "1", question: "   \t", answer: "x" }).title).toBe(""))
})
