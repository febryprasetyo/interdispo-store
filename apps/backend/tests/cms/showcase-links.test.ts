import { DEFAULT_CMS_SECTIONS } from "../../src/lib/cms/defaults"
import {
  buildShowcaseFilterUrl,
  isValidShowcaseFilterOverride,
  resolveShowcaseCtaLabel,
  resolveShowcaseFilterUrl,
} from "../../src/lib/cms/showcase-filter-url"
import { validateSectionPayload } from "../../src/lib/cms/validators"

describe("showcase filter url", () => {
  it("keeps the legacy category link when no params are set", () => {
    expect(resolveShowcaseFilterUrl({ categorySlug: "masker-medis" })).toBe("/katalog?kategori=masker-medis")
    expect(resolveShowcaseFilterUrl({ categorySlug: "masker-medis", filterParams: {} })).toBe("/katalog?kategori=masker-medis")
    expect(resolveShowcaseFilterUrl({ categorySlug: "masker-medis", filterParams: { sort: "popular" } })).toBe(
      "/katalog?kategori=masker-medis"
    )
  })

  it("appends builder params", () => {
    expect(
      buildShowcaseFilterUrl("kateter", { sort: "discount", izin: "akd", inStock: true, q: "foley 16" })
    ).toBe("/katalog?kategori=kateter&q=foley+16&sort=discount&izin=akd&inStock=true")
  })

  it("uses a valid manual override and ignores an unsafe one", () => {
    expect(resolveShowcaseFilterUrl({ categorySlug: "x", filterUrlOverride: "/katalog?sort=price-asc" })).toBe(
      "/katalog?sort=price-asc"
    )
    expect(resolveShowcaseFilterUrl({ categorySlug: "x", filterUrlOverride: "javascript:alert(1)" })).toBe(
      "/katalog?kategori=x"
    )
    expect(isValidShowcaseFilterOverride("//evil.com/katalog")).toBe(false)
    expect(isValidShowcaseFilterOverride("/katalogx")).toBe(false)
  })

  it("defaults the cta label", () => {
    expect(resolveShowcaseCtaLabel(undefined)).toBe("LIHAT PRODUK")
    expect(resolveShowcaseCtaLabel("  ")).toBe("LIHAT PRODUK")
    expect(resolveShowcaseCtaLabel("Belanja")).toBe("Belanja")
  })
})

describe("optional link fields in section validators", () => {
  it("accepts existing stored data without the new fields", () => {
    expect(validateSectionPayload("category_showcases", DEFAULT_CMS_SECTIONS.category_showcases).success).toBe(true)
    expect(validateSectionPayload("trust_pillars", DEFAULT_CMS_SECTIONS.trust_pillars).success).toBe(true)
  })

  it("validates showcase cta/filter fields", () => {
    const base = DEFAULT_CMS_SECTIONS.category_showcases.items[0]
    const ok = validateSectionPayload("category_showcases", {
      items: [{ ...base, ctaLabel: "Belanja", filterParams: { sort: "discount", inStock: true }, filterUrlOverride: "" }],
    })
    expect(ok.success).toBe(true)
    const bad = validateSectionPayload("category_showcases", {
      items: [{ ...base, filterUrlOverride: "https://evil.example/katalog" }],
    })
    expect(bad.success).toBe(false)
  })

  it("validates trust pillar href", () => {
    const base = DEFAULT_CMS_SECTIONS.trust_pillars.items[0]
    expect(validateSectionPayload("trust_pillars", { items: [{ ...base, href: "/lokasi-toko" }] }).success).toBe(true)
    expect(validateSectionPayload("trust_pillars", { items: [{ ...base, href: "javascript:alert(1)" }] }).success).toBe(false)
  })
})
