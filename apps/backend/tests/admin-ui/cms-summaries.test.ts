import { trustPillarSummary } from "../../src/admin/components/cms/trust-pillars/trust-pillars-summary"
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
