import { afterEach, describe, expect, it, vi } from "vitest"
import { absoluteUrl, isIndexable } from "@/lib/seo/site"
import { buildPageMetadata } from "@/lib/seo/metadata"

afterEach(() => vi.unstubAllEnvs())

describe("isIndexable", () => {
  it("is false when SITE_ENV is unset", () => {
    vi.stubEnv("SITE_ENV", "")
    expect(isIndexable("production")).toBe(false)
  })
  it("is true for SITE_ENV=production and CMS production", () => {
    vi.stubEnv("SITE_ENV", "production")
    expect(isIndexable("production")).toBe(true)
  })
  it("is false for CMS sandbox", () => {
    vi.stubEnv("SITE_ENV", "production")
    expect(isIndexable("sandbox")).toBe(false)
  })
  it("fails closed when CMS environment is unknown", () => {
    vi.stubEnv("SITE_ENV", "production")
    expect(isIndexable(undefined)).toBe(false)
    expect(isIndexable(null)).toBe(false)
  })
})

describe("absoluteUrl", () => {
  it("uses the default origin", () => {
    vi.stubEnv("SITE_URL", "")
    expect(absoluteUrl("/produk/a")).toBe("https://www.interdispo.co.id/produk/a")
  })
  it("strips trailing slash from SITE_URL", () => {
    vi.stubEnv("SITE_URL", "https://x.test/")
    expect(absoluteUrl("/produk/a")).toBe("https://x.test/produk/a")
  })
})

describe("buildPageMetadata", () => {
  it("sets canonical, locale and summary card", () => {
    const m = buildPageMetadata({ path: "/katalog", title: "T" })
    expect(m.alternates?.canonical).toBe("/katalog")
    expect((m.openGraph as { locale?: string }).locale).toBe("id_ID")
    expect((m.twitter as { card?: string }).card).toBe("summary")
  })
  it("uses large image card, siteName and article type", () => {
    const m = buildPageMetadata({ path: "/a", images: ["/i.png"], siteName: "S", type: "article" })
    expect((m.twitter as { card?: string }).card).toBe("summary_large_image")
    expect((m.openGraph as { siteName?: string }).siteName).toBe("S")
    expect((m.openGraph as { type?: string }).type).toBe("article")
  })
})
