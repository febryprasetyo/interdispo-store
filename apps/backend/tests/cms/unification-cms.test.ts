const mockQuery = jest.fn()
const mockEnsureCmsSeeded = jest.fn()

jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({ query: mockQuery }),
}))

jest.mock("../../src/lib/cms/sections-store", () => ({
  ensureCmsSeeded: (...args: unknown[]) => mockEnsureCmsSeeded(...args),
}))

import {
  DEFAULT_BEST_SELLERS,
  DEFAULT_EDUKASI_SETTINGS,
  DEFAULT_STATIC_PAGES,
  DEFAULT_STORE_BRANDING_POLICIES,
  cloneUnificationDefault,
} from "../../src/lib/cms/unification-defaults"
import {
  validateBestSellers,
  validateEdukasiSettings,
  validateStaticPageUpsert,
  validateStoreBrandingPolicies,
  validateStoreSettingsPutPayload,
} from "../../src/lib/cms/unification-validators"
import {
  createStaticPage,
  deleteStaticPage,
  getPublishedStaticPageBySlug,
  getStaticPageById,
  listStaticPages,
  updateStaticPage,
} from "../../src/lib/cms/static-pages-store"
import {
  buildPublicStoreSettingsPayload,
  getAdminStoreSettings,
  saveAdminStoreSettings,
} from "../../src/lib/cms/unification-store"
import { DEFAULT_STORE_CONFIG } from "../../src/lib/cms/store-config"

describe("unification CMS defaults", () => {
  test("default Produk Terbaru headerNavLink points to /katalog?sort=newest", () => {
    const newest = DEFAULT_STORE_BRANDING_POLICIES.headerNavLinks.find(
      (link) => link.label === "Produk Terbaru"
    )
    expect(newest).toBeDefined()
    expect(newest?.href).toBe("/katalog?sort=newest")
    expect(newest?.href).not.toContain("popular")
  })

  test("default best_sellers and edukasi_settings match baseline specs", () => {
    expect(DEFAULT_BEST_SELLERS.enabled).toBe(true)
    expect(DEFAULT_BEST_SELLERS.heading).toBe("Produk Terlaris Interdispo")
    expect(DEFAULT_BEST_SELLERS.selectionMode).toBe("auto_popular")
    expect(DEFAULT_BEST_SELLERS.maxItems).toBe(10)
    expect(DEFAULT_BEST_SELLERS.ctaHref).toBe("/katalog?sort=popular")
    expect(DEFAULT_EDUKASI_SETTINGS.pageTitle).toBe("Berita & Edukasi Kesehatan")
  })

  test("default static pages cover footerServiceLinks /info/[slug] targets", () => {
    const slugs = new Set(DEFAULT_STATIC_PAGES.map((p) => p.slug))
    expect(slugs.has("cara-pemesanan-faktur-pajak")).toBe(true)
    expect(slugs.has("kebijakan-pengiriman")).toBe(true)
    expect(slugs.has("syarat-ketentuan")).toBe(true)
    expect(slugs.has("kebijakan-privasi")).toBe(true)
  })

  test("every footer /info/[slug] link has a default static page", () => {
    const slugs = new Set(DEFAULT_STATIC_PAGES.map((p) => p.slug))
    const links = [
      ...DEFAULT_STORE_BRANDING_POLICIES.footerServiceLinks,
      ...DEFAULT_STORE_BRANDING_POLICIES.footerInfoLinks,
    ]
    for (const link of links) {
      if (link.href.startsWith("/info/")) {
        expect(slugs.has(link.href.slice("/info/".length))).toBe(true)
      }
    }
    expect(slugs.has("tentang-interdispo")).toBe(true)
    expect(slugs.has("hubungi-kami")).toBe(true)
  })
})

describe("unification CMS validators", () => {
  test("all unification defaults pass Zod validation", () => {
    expect(validateStoreBrandingPolicies(cloneUnificationDefault(DEFAULT_STORE_BRANDING_POLICIES)).success).toBe(true)
    expect(validateBestSellers(cloneUnificationDefault(DEFAULT_BEST_SELLERS)).success).toBe(true)
    expect(validateEdukasiSettings(cloneUnificationDefault(DEFAULT_EDUKASI_SETTINGS)).success).toBe(true)
    for (const page of DEFAULT_STATIC_PAGES) {
      expect(validateStaticPageUpsert(cloneUnificationDefault(page)).success).toBe(true)
    }
  })

  test("rejects unsafe nav href, negative business threshold, and script in static page", () => {
    const bp = cloneUnificationDefault(DEFAULT_STORE_BRANDING_POLICIES)
    bp.headerNavLinks[0].href = "javascript:alert(1)"
    expect(validateStoreBrandingPolicies(bp).success).toBe(false)

    const bp2 = cloneUnificationDefault(DEFAULT_STORE_BRANDING_POLICIES)
    bp2.businessRules.lowStockThreshold = 0
    expect(validateStoreBrandingPolicies(bp2).success).toBe(false)

    const page = cloneUnificationDefault(DEFAULT_STATIC_PAGES[0])
    page.contentHtml = "<p>ok</p><script>alert(1)</script>"
    expect(validateStaticPageUpsert(page).success).toBe(false)
  })

  test("validateStoreSettingsPutPayload validates subsets and rejects empty objects", () => {
    expect(validateStoreSettingsPutPayload({}).success).toBe(false)
    const partial = validateStoreSettingsPutPayload({
      bestSellers: cloneUnificationDefault(DEFAULT_BEST_SELLERS),
    })
    expect(partial.success).toBe(true)

    const bad = validateStoreSettingsPutPayload({
      bestSellers: { ...cloneUnificationDefault(DEFAULT_BEST_SELLERS), maxItems: 99 },
    })
    expect(bad.success).toBe(false)
    if (!bad.success) {
      expect(bad.issues[0].path).toBe("bestSellers.maxItems")
    }
  })
})

describe("static-pages-store", () => {
  beforeEach(() => {
    mockQuery.mockReset()
    mockEnsureCmsSeeded.mockReset()
  })

  const sampleRow = {
    id: "cmspage_123",
    slug: "syarat-ketentuan",
    title: "Syarat & Ketentuan Belanja",
    badge: "Ketentuan Layanan",
    content_html: "<p>Konten</p>",
    seo_title: "SEO Title",
    seo_description: "SEO Desc",
    status: "published",
    updated_by: "admin@interdispo.id",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  }

  test("listStaticPages, getStaticPageById, and getPublishedStaticPageBySlug map rows cleanly", async () => {
    mockQuery
      .mockResolvedValue({ rows: [], rowCount: 0 })
    // First list call triggers seed queries + list + count
    mockQuery
      .mockResolvedValueOnce({ rows: [] }) // CREATE TABLE
    for (let i = 0; i < DEFAULT_STATIC_PAGES.length; i++) {
      mockQuery.mockResolvedValueOnce({ rowCount: 1, rows: [] })
    }
    mockQuery
      .mockResolvedValueOnce({ rows: [sampleRow] })
      .mockResolvedValueOnce({ rows: [{ count: "1" }] })

    const list = await listStaticPages({ status: "published" })
    expect(list.count).toBe(1)
    expect(list.items[0].slug).toBe("syarat-ketentuan")

    mockQuery.mockResolvedValueOnce({ rows: [sampleRow] })
    const byId = await getStaticPageById("cmspage_123")
    expect(byId?.title).toBe("Syarat & Ketentuan Belanja")

    mockQuery.mockResolvedValueOnce({ rows: [] })
    const missing = await getPublishedStaticPageBySlug("draft-slug")
    expect(missing).toBeNull()
  })

  test("createStaticPage maps 23505 to 409 SLUG_CONFLICT and update/delete work", async () => {
    mockQuery.mockRejectedValueOnce({ code: "23505" })
    await expect(
      createStaticPage(cloneUnificationDefault(DEFAULT_STATIC_PAGES[0]), "admin@interdispo.id")
    ).rejects.toMatchObject({ status: 409, code: "SLUG_CONFLICT" })

    mockQuery
      .mockResolvedValueOnce({ rows: [sampleRow] })
      .mockResolvedValueOnce({ rows: [{ ...sampleRow, title: "Updated" }] })
    const updated = await updateStaticPage("cmspage_123", { title: "Updated" }, "admin@interdispo.id")
    expect(updated?.title).toBe("Updated")

    mockQuery.mockResolvedValueOnce({ rowCount: 1 })
    expect(await deleteStaticPage("cmspage_123")).toBe(true)
  })
})

describe("unification-store", () => {
  beforeEach(() => {
    mockQuery.mockReset()
    mockEnsureCmsSeeded.mockReset()
    jest.restoreAllMocks()
  })

  test("buildPublicStoreSettingsPayload falls back gracefully to defaults when DB is unreachable", async () => {
    mockEnsureCmsSeeded.mockRejectedValue(new Error("db offline"))
    jest.spyOn(console, "warn").mockImplementation(() => {})

    const res = await buildPublicStoreSettingsPayload()
    expect(res.branding.storeName).toBe("Interdispo Store")
    expect(res.businessRules.freeShippingThreshold).toBe(250000)
    expect(res.paymentMethods.length).toBeGreaterThan(0)
    expect(res.shippingPartners.length).toBeGreaterThan(0)
    expect(res.paymentMode).toBe("mock")
    expect(res.shippingMode).toBe("mock")
  })

  test("getAdminStoreSettings & saveAdminStoreSettings read and persist unification sections", async () => {
    mockEnsureCmsSeeded.mockResolvedValue(undefined)
    // ensureUnificationSectionsSeeded runs 5 inserts on first call in this test file
    for (let i = 0; i < 5; i++) mockQuery.mockResolvedValueOnce({ rowCount: 1, rows: [] })
    // 3 reads + store_config seed + store_config read
    mockQuery
      .mockResolvedValueOnce({ rows: [{ payload: DEFAULT_STORE_BRANDING_POLICIES }] })
      .mockResolvedValueOnce({ rows: [{ payload: DEFAULT_BEST_SELLERS }] })
      .mockResolvedValueOnce({ rows: [{ payload: DEFAULT_EDUKASI_SETTINGS }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({ rows: [{ payload: DEFAULT_STORE_CONFIG }] })

    const admin = await getAdminStoreSettings()
    expect(admin.bestSellers.heading).toBe("Produk Terlaris Interdispo")
    expect(admin.storeConfig.paymentMethods.length).toBe(8)

    const customBest = { ...cloneUnificationDefault(DEFAULT_BEST_SELLERS), heading: "Top Produk Medis" }
    mockQuery
      .mockResolvedValueOnce({ rows: [{ payload: customBest }] })
      .mockResolvedValueOnce({ rows: [{ payload: DEFAULT_STORE_BRANDING_POLICIES }] })
      .mockResolvedValueOnce({ rows: [{ payload: customBest }] })
      .mockResolvedValueOnce({ rows: [{ payload: DEFAULT_EDUKASI_SETTINGS }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({ rows: [{ payload: DEFAULT_STORE_CONFIG }] })

    const saved = await saveAdminStoreSettings({ bestSellers: customBest }, "admin@interdispo.id")
    expect(saved.bestSellers.heading).toBe("Top Produk Medis")
  })
})
