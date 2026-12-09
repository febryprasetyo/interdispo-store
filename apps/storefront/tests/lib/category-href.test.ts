import { describe, expect, it } from "vitest"
import { categoryHref, legacyCatalogRedirect } from "@/lib/seo/category-href"

describe("categoryHref", () => {
  it("builds a clean category path", () => {
    expect(categoryHref("sarung-tangan")).toBe("/katalog/sarung-tangan")
  })

  it("appends remaining params", () => {
    expect(categoryHref("sarung-tangan", new URLSearchParams("sort=price-asc"))).toBe(
      "/katalog/sarung-tangan?sort=price-asc"
    )
  })

  it("ignores empty params and encodes the slug", () => {
    expect(categoryHref("a b", new URLSearchParams())).toBe("/katalog/a%20b")
  })
})

describe("legacyCatalogRedirect", () => {
  it("maps ?kategori= to the category path keeping other params", () => {
    expect(legacyCatalogRedirect({ kategori: "masker", sort: "newest" })).toBe(
      "/katalog/masker?sort=newest"
    )
  })

  it("keeps repeated params", () => {
    expect(legacyCatalogRedirect({ kategori: ["masker"], q: ["a", "b"] })).toBe(
      "/katalog/masker?q=a&q=b"
    )
  })

  it("returns null without a category", () => {
    expect(legacyCatalogRedirect({ q: "x" })).toBeNull()
    expect(legacyCatalogRedirect({ kategori: "  " })).toBeNull()
  })
})
