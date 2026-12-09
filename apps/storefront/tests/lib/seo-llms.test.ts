import { afterEach, describe, expect, it, vi } from "vitest"
import type { Category } from "@/lib/data/types"
import type { CmsArticleRecord, StoreLocationConfig, StoreNavLinkItem } from "@/lib/api/types"
import { buildLlmsText } from "@/lib/seo/llms-text"
import { GET } from "@/app/llms.txt/route"

const api = vi.hoisted(() => ({
  getCmsShell: vi.fn(),
  getCategories: vi.fn(),
  getStoreLocation: vi.fn(),
  getCmsArticles: vi.fn(),
  getStoreSettings: vi.fn(),
}))
vi.mock("@/lib/api/server", () => ({ storefrontServerApi: api }))

afterEach(() => {
  vi.unstubAllEnvs()
  Object.values(api).forEach((m) => m.mockReset())
})

const location = {
  warehouseCard: {
    address: "Jl. Rawagelam II No. 1,\nJakarta Timur",
    sameDayRules: [
      { id: "1", courierLabel: "Gojek", prefixText: "", cutoffTime: "14:00", suffixText: "" },
      { id: "2", courierLabel: "Grab", prefixText: "", cutoffTime: "15:30", suffixText: "" },
    ],
  },
  csCard: { whatsappDisplay: "0878-3492-8999", email: "cs@interdispo.id" },
} as unknown as StoreLocationConfig

const input = {
  branding: { storeName: "Interdispo", defaultSeoDescription: "Toko online alat kesehatan." },
  contact: location.csCard,
  location,
  categories: [{ slug: "alat-tensi", name: "Alat Tensi", description: "Tensimeter dan aksesori" }] as Category[],
  articles: [
    { slug: "tips", title: "Tips Tensi", excerpt: "Cara ukur", status: "published" },
    { slug: "draft", title: "Draf", excerpt: "x", status: "draft" },
  ] as CmsArticleRecord[],
  infoLinks: [{ label: "FAQ", href: "/info/faq", isActive: true }] as StoreNavLinkItem[],
}

describe("buildLlmsText", () => {
  const text = buildLlmsText(input as Parameters<typeof buildLlmsText>[0])
  const lines = text.split("\n")

  it("starts with title and summary", () => {
    expect(lines[0]).toBe("# Interdispo")
    expect(lines[2]).toBe("> Toko online alat kesehatan.")
  })

  it("has all sections", () => {
    for (const h of ["## Tentang", "## Cara Pesan", "## Kategori Produk", "## Edukasi", "## Informasi & Kebijakan"]) {
      expect(text).toContain(h)
    }
  })

  it("states online-only ordering, no walk-in, WhatsApp, same-day rules", () => {
    expect(text).toMatch(/online/i)
    expect(text).toMatch(/tidak melayani kunjungan langsung/i)
    expect(text).toContain("0878-3492-8999")
    expect(text).toContain("Gojek")
    expect(text).toContain("14:00")
    expect(text).toContain("Grab")
    expect(text).toContain("15:30")
  })

  it("lists warehouse address (no visits) and contact email on single lines", () => {
    expect(text).toContain("- Alamat gudang (tidak menerima kunjungan): Jl. Rawagelam II No. 1, Jakarta Timur")
    expect(text).toContain("- Email layanan pelanggan: cs@interdispo.id")
  })

  it("lists categories, published articles and info links with absolute URLs", () => {
    expect(text).toContain("- [Alat Tensi](https://www.interdispo.co.id/katalog/alat-tensi): Tensimeter dan aksesori")
    expect(text).toContain("https://www.interdispo.co.id/edukasi/tips")
    expect(text).not.toContain("/edukasi/draft")
    expect(text).toContain("- [FAQ](https://www.interdispo.co.id/info/faq)")
  })

  it("avoids forbidden phrases", () => {
    expect(text).not.toMatch(/ambil di (toko|tempat)/i)
    expect(text).not.toMatch(/b[m]hp/i)
  })
})

describe("llms.txt route", () => {
  it("returns 404 when not indexable", async () => {
    vi.stubEnv("SITE_ENV", "production")
    api.getCmsShell.mockResolvedValue({ environment: "sandbox" })
    expect((await GET()).status).toBe(404)
  })

  it("returns 404 when a fetch rejects", async () => {
    vi.stubEnv("SITE_ENV", "production")
    api.getCmsShell.mockResolvedValue({ environment: "production" })
    api.getCategories.mockRejectedValue(new Error("boom"))
    api.getStoreLocation.mockResolvedValue(location)
    api.getCmsArticles.mockResolvedValue({ items: [] })
    expect((await GET()).status).toBe(404)
  })

  it("returns text/plain 200 when indexable", async () => {
    vi.stubEnv("SITE_ENV", "production")
    api.getCmsShell.mockResolvedValue({
      environment: "production",
      branding: input.branding,
      footerInfoLinks: input.infoLinks,
    })
    api.getCategories.mockResolvedValue(input.categories)
    api.getStoreLocation.mockResolvedValue(location)
    api.getCmsArticles.mockResolvedValue({ items: input.articles })
    const res = await GET()
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8")
    expect(await res.text()).toContain("# Interdispo")
  })

  it("falls back to store settings branding, 404 when both missing", async () => {
    vi.stubEnv("SITE_ENV", "production")
    api.getCmsShell.mockResolvedValue({ environment: "production" })
    api.getCategories.mockResolvedValue(input.categories)
    api.getStoreLocation.mockResolvedValue(location)
    api.getCmsArticles.mockResolvedValue({ items: [] })
    api.getStoreSettings.mockResolvedValue({ branding: input.branding })
    const res = await GET()
    expect(res.status).toBe(200)
    expect(await res.text()).toContain("# Interdispo")
    api.getStoreSettings.mockResolvedValue({})
    expect((await GET()).status).toBe(404)
  })
})
