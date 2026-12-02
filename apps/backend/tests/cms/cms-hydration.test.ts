import { DEFAULT_CMS_SECTIONS } from "../../src/lib/cms/defaults"
import { DEFAULT_BEST_SELLERS, DEFAULT_EDUKASI_SETTINGS } from "../../src/lib/cms/unification-defaults"
import type { StorefrontProduct } from "../../src/lib/cms/catalog-types"

const mockListCmsArticles = jest.fn()
const mockLoadPublishedProducts = jest.fn()
const mockLoadActiveCategories = jest.fn()
const mockGetCmsSectionPayload = jest.fn()
const mockGetBestSellersConfig = jest.fn()
const mockGetEdukasiSettings = jest.fn()

jest.mock("../../src/lib/cms/articles-store", () => ({
  listCmsArticles: (...args: unknown[]) => mockListCmsArticles(...args),
}))

jest.mock("../../src/lib/cms/catalog-queries", () => ({
  loadPublishedProducts: (...args: unknown[]) => mockLoadPublishedProducts(...args),
  loadActiveCategories: (...args: unknown[]) => mockLoadActiveCategories(...args),
}))

jest.mock("../../src/lib/cms/sections-store", () => ({
  getCmsSectionPayload: (...args: unknown[]) => mockGetCmsSectionPayload(...args),
}))

jest.mock("../../src/lib/cms/unification-store", () => ({
  getBestSellersConfig: (...args: unknown[]) => mockGetBestSellersConfig(...args),
  getEdukasiSettings: (...args: unknown[]) => mockGetEdukasiSettings(...args),
}))

import {
  buildPublicHomepagePayload,
  dedupeAndCapShowcaseProducts,
  mapArticleToHealthTip,
  popularFirst,
  resolveBestDealsState,
  resolveBestSellersState,
} from "../../src/lib/cms/catalog-hydrator"

function product(id: string, overrides: Partial<StorefrontProduct> = {}): StorefrontProduct {
  return {
    id,
    slug: id,
    sku: id.toUpperCase(),
    title: `Produk ${id}`,
    shortName: id,
    categoryId: "cat-apd-proteksi",
    categorySlug: "apd-proteksi",
    categoryName: "APD & Proteksi",
    price: 10000,
    stock: 10,
    metadata: { nie_akd_akl: null, kemasan_unit: "Box", brand: "INTERDISPO", requires_unboxing_video: true },
    weightGrams: 100,
    dimensionsCm: "",
    description: "",
    imageUrl: "/images/x.jpg",
    images: ["/images/x.jpg"],
    clinicalSpecs: [],
    ...overrides,
  }
}

const config = () => JSON.parse(JSON.stringify(DEFAULT_CMS_SECTIONS.best_deals)) as typeof DEFAULT_CMS_SECTIONS.best_deals
const NOW = Date.parse("2026-12-01T05:00:00.000Z")

describe("resolveBestDealsState", () => {
  const catalog = [
    product("a", { discountPercent: 10 }),
    product("b", { discountPercent: 40 }),
    product("c", { discountPercent: 25, isBestDeal: true }),
    product("d"),
    product("e", { discountPercent: 5 }),
    product("f", { discountPercent: 15 }),
    product("g", { discountPercent: 30 }),
  ]

  test("disabled config returns no deals", () => {
    const cfg = config()
    cfg.enabled = false
    const result = resolveBestDealsState(cfg, catalog, NOW)
    expect(result.config.enabled).toBe(false)
    expect(result.deals).toEqual([])
  })

  test("expired fixed deadline with hide_section suppresses the section", () => {
    const cfg = config()
    cfg.countdownMode = "fixed_deadline"
    cfg.countdownEndAt = "2026-11-30T00:00:00.000Z"
    cfg.expiredBehavior = "hide_section"
    const result = resolveBestDealsState(cfg, catalog, NOW)
    expect(result.config.enabled).toBe(false)
    expect(result.deals).toEqual([])
  })

  test("expired fixed deadline with hide_timer keeps products and hides the timer", () => {
    const cfg = config()
    cfg.countdownMode = "fixed_deadline"
    cfg.countdownEndAt = "2026-11-30T00:00:00.000Z"
    cfg.expiredBehavior = "hide_timer"
    const result = resolveBestDealsState(cfg, catalog, NOW)
    expect(result.config.countdownMode).toBe("hidden")
    expect(result.deals.length).toBeGreaterThan(0)
  })

  test("future fixed deadline keeps the countdown", () => {
    const cfg = config()
    cfg.countdownMode = "fixed_deadline"
    cfg.countdownEndAt = "2026-12-31T00:00:00.000Z"
    expect(resolveBestDealsState(cfg, catalog, NOW).config.countdownMode).toBe("fixed_deadline")
  })

  test("manual mode keeps admin order, skips unknown ids, caps at maxItems", () => {
    const cfg = config()
    cfg.selectionMode = "manual"
    cfg.productIds = ["e", "missing", "a", "d", "b"]
    cfg.maxItems = 3
    const ids = resolveBestDealsState(cfg, catalog, NOW).deals.map((p) => p.id)
    expect(ids).toEqual(["e", "a", "d"])
  })

  test("auto_discount picks flagged deals first, then highest discount", () => {
    const cfg = config()
    cfg.maxItems = 4
    const ids = resolveBestDealsState(cfg, catalog, NOW).deals.map((p) => p.id)
    expect(ids).toEqual(["c", "b", "g", "f"])
  })
})

describe("dedupeAndCapShowcaseProducts", () => {
  test("dedupes across source categories and caps at 4", () => {
    const groups = [
      [product("a"), product("b"), product("c")],
      [product("b"), product("c"), product("d"), product("e")],
    ]
    expect(dedupeAndCapShowcaseProducts(groups).map((p) => p.id)).toEqual(["a", "b", "c", "d"])
  })
})

describe("mapArticleToHealthTip", () => {
  test("links to /edukasi/<slug> with formatted date line", () => {
    const tip = mapArticleToHealthTip({
      id: "x",
      slug: "panduan-x",
      title: "Judul",
      tag: "TAG",
      tagColor: "#014EA2",
      coverImage: "/images/a.jpg",
      excerpt: "Ringkas",
      contentMarkdown: "",
      contentHtml: "",
      readTimeMinutes: 3,
      externalHref: null,
      relatedProductIds: [],
      status: "published",
      isFeatured: true,
      sortOrder: 1,
      publishedAt: "2026-11-26T08:00:00.000Z",
      authorName: "Tim",
      seoTitle: null,
      seoDescription: null,
      createdAt: "",
      updatedAt: "",
    })
    expect(tip.href).toBe("/edukasi/panduan-x")
    expect(tip.dt).toBe("26 Nov 2026 • 3 menit baca")
  })
})

describe("popularFirst, resolveBestSellersState & buildPublicHomepagePayload", () => {
  beforeEach(() => {
    mockListCmsArticles.mockReset()
    mockLoadPublishedProducts.mockReset()
    mockLoadActiveCategories.mockReset()
    mockGetCmsSectionPayload.mockReset()
    mockGetBestSellersConfig.mockReset()
    mockGetEdukasiSettings.mockReset()
  })

  test("popularFirst uses soldCount as tie-breaker after isBestSeller", () => {
    const sorted = [
      product("low", { soldCount: 5 }),
      product("high", { soldCount: 80 }),
      product("seller", { isBestSeller: true, soldCount: 1 }),
    ].sort(popularFirst)
    expect(sorted.map((p) => p.id)).toEqual(["seller", "high", "low"])
  })

  test("resolveBestSellersState handles disabled, auto_popular, and manual productIds", () => {
    const catalog = [
      product("p1", { soldCount: 10 }),
      product("p2", { isBestSeller: true, soldCount: 2 }),
      product("p3", { soldCount: 50 }),
    ]

    expect(resolveBestSellersState({ ...DEFAULT_BEST_SELLERS, enabled: false }, catalog).products).toEqual([])

    const auto = resolveBestSellersState({ ...DEFAULT_BEST_SELLERS, maxItems: 2 }, catalog)
    expect(auto.products.map((p) => p.id)).toEqual(["p2", "p3"])

    const manual = resolveBestSellersState(
      { ...DEFAULT_BEST_SELLERS, selectionMode: "manual", productIds: ["p3", "missing", "p1"], maxItems: 2 },
      catalog
    )
    expect(manual.products.map((p) => p.id)).toEqual(["p3", "p1"])
  })

  test("buildPublicHomepagePayload requests featured articles and hydrates bestSellers object", async () => {
    mockGetCmsSectionPayload.mockImplementation(async (key: keyof typeof DEFAULT_CMS_SECTIONS) =>
      JSON.parse(JSON.stringify(DEFAULT_CMS_SECTIONS[key]))
    )
    mockGetBestSellersConfig.mockResolvedValue(JSON.parse(JSON.stringify(DEFAULT_BEST_SELLERS)))
    mockGetEdukasiSettings.mockResolvedValue(JSON.parse(JSON.stringify(DEFAULT_EDUKASI_SETTINGS)))
    mockLoadPublishedProducts.mockResolvedValue([product("p1")])
    mockLoadActiveCategories.mockResolvedValue([])
    mockListCmsArticles.mockResolvedValue({ items: [], count: 0 })

    const payload = await buildPublicHomepagePayload()
    expect(mockListCmsArticles).toHaveBeenCalledWith({ status: "published", featured: true, limit: 3 })
    expect(payload.healthTips).toEqual([])
    expect(payload.bestSellers.config.heading).toBe("Produk Terlaris Interdispo")
    expect(payload.bestSellers.products.map((p) => p.id)).toEqual(["p1"])
    expect(payload.edukasiSettings.homepageHeading).toBe(DEFAULT_EDUKASI_SETTINGS.homepageHeading)
  })
})
