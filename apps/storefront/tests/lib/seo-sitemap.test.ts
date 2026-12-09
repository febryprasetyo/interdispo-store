import { afterEach, describe, expect, it, vi } from "vitest"
import type { Category, Product } from "@/lib/data/types"
import type { CmsArticleRecord, StoreNavLinkItem } from "@/lib/api/types"
import { buildSitemapEntries, infoSlugsFromLinks } from "@/lib/seo/sitemap-entries"
import sitemap from "@/app/sitemap"

const api = vi.hoisted(() => ({
  getCmsShell: vi.fn(),
  getCategories: vi.fn(),
  getProducts: vi.fn(),
  getCmsArticles: vi.fn(),
}))
vi.mock("@/lib/api/server", () => ({ storefrontServerApi: api }))

afterEach(() => {
  vi.unstubAllEnvs()
  Object.values(api).forEach((m) => m.mockReset())
})

const cat = (slug: string) => ({ slug }) as Category
const prod = (slug: string) => ({ slug }) as Product
const art = (slug: string, status: string) =>
  ({ slug, status, updatedAt: "2026-01-02T00:00:00.000Z" }) as CmsArticleRecord
const link = (href: string, isActive = true) => ({ href, isActive }) as StoreNavLinkItem

describe("infoSlugsFromLinks", () => {
  it("keeps only active /info/ links, deduplicated", () => {
    expect(
      infoSlugsFromLinks([link("/info/faq"), link("/info/faq"), link("/info/off", false), link("/katalog"), link("/info/syarat?x=1")])
    ).toEqual(["faq", "syarat"])
  })
})

describe("buildSitemapEntries", () => {
  const entries = buildSitemapEntries({
    categories: [cat("alat-tensi"), cat("alat-tensi")],
    products: [prod("p-1"), prod("p-2")],
    articles: [art("a-1", "published"), art("a-2", "draft")],
    infoSlugs: ["faq"],
  })
  const urls = entries.map((e) => e.url)

  it("lists static, category, product, article and info URLs as absolute", () => {
    const expected = ["", "/katalog", "/edukasi", "/lokasi-toko", "/katalog/alat-tensi", "/produk/p-1", "/produk/p-2", "/edukasi/a-1", "/info/faq"]
    for (const p of expected) expect(urls).toContain(`https://www.interdispo.co.id${p || "/"}`)
  })

  it("skips unpublished articles and sets lastModified from updatedAt", () => {
    expect(urls).not.toContain("https://www.interdispo.co.id/edukasi/a-2")
    const a = entries.find((e) => e.url.endsWith("/edukasi/a-1"))!
    expect(a.lastModified).toBe("2026-01-02T00:00:00.000Z")
  })

  it("has no duplicates and no query strings", () => {
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls.some((u) => u.includes("?"))).toBe(false)
  })
})

describe("sitemap() fail-closed", () => {
  it("returns [] when not indexable", async () => {
    vi.stubEnv("SITE_ENV", "production")
    api.getCmsShell.mockResolvedValue({ environment: "sandbox" })
    expect(await sitemap()).toEqual([])
    expect(api.getProducts).not.toHaveBeenCalled()
  })

  it("returns [] when a fetch rejects", async () => {
    vi.stubEnv("SITE_ENV", "production")
    api.getCmsShell.mockResolvedValue({ environment: "production" })
    api.getCategories.mockResolvedValue([cat("x")])
    api.getProducts.mockRejectedValue(new Error("boom"))
    api.getCmsArticles.mockResolvedValue({ items: [] })
    expect(await sitemap()).toEqual([])
  })

  it("pages products by offset and stops on an empty page", async () => {
    vi.stubEnv("SITE_ENV", "production")
    api.getCmsShell.mockResolvedValue({ environment: "production", headerNavLinks: [link("/info/faq")] })
    api.getCategories.mockResolvedValue([cat("x")])
    api.getCmsArticles.mockResolvedValue({ items: [art("a", "published")] })
    api.getProducts
      .mockResolvedValueOnce({ products: [prod("p1")], count: 150 })
      .mockResolvedValueOnce({ products: [], count: 150 })
    const urls = (await sitemap()).map((e) => e.url)
    expect(api.getProducts).toHaveBeenCalledTimes(2)
    expect(api.getProducts).toHaveBeenNthCalledWith(2, { limit: 100, offset: 1 })
    expect(urls).toContain("https://www.interdispo.co.id/produk/p1")
    expect(urls).toContain("https://www.interdispo.co.id/info/faq")
  })
})
