import type { CmsSectionRecord } from "@interdispo/shared-types" with { "resolution-mode": "import" }

const query = jest.fn()
const seedCmsData = jest.fn(async () => undefined)

jest.mock("../../src/lib/db", () => ({ getPgPool: () => ({ query }) }))
jest.mock("../../src/scripts/seed-cms", () => ({ seedCmsData: (...args: unknown[]) => seedCmsData(...(args as [])) }))

import { cloneDefaultSection, CMS_SECTION_KEYS } from "../../src/lib/cms/defaults"
import {
  buildCmsOverview,
  ensureCmsSeeded,
  getAllCmsSections,
  getCmsSection,
  getCmsSectionPayload,
  summarizeSection,
  upsertCmsSection,
} from "../../src/lib/cms/sections-store"

function record<K extends CmsSectionRecord["sectionKey"]>(sectionKey: K, payload: unknown): CmsSectionRecord {
  return { sectionKey, payload, updatedBy: "admin@interdispo.id", updatedAt: null } as unknown as CmsSectionRecord
}

describe("CMS sections store", () => {
  let warn: jest.SpyInstance

  beforeEach(() => {
    query.mockReset()
    warn = jest.spyOn(console, "warn").mockImplementation(() => undefined)
  })
  afterEach(() => warn.mockRestore())

  it("seeds once per process", async () => {
    await ensureCmsSeeded()
    await ensureCmsSeeded()
    expect(seedCmsData).toHaveBeenCalledTimes(1)
  })

  it("reads a stored section and converts the timestamp", async () => {
    const payload = cloneDefaultSection("hero_slider")
    query.mockResolvedValueOnce({
      rows: [{ section_key: "hero_slider", payload, updated_by: "cs@interdispo.id", updated_at: "2026-12-01T01:02:03Z" }],
    })
    const rec = await getCmsSection("hero_slider")
    expect(rec).toEqual({
      sectionKey: "hero_slider",
      payload,
      updatedBy: "cs@interdispo.id",
      updatedAt: "2026-12-01T01:02:03.000Z",
    })
  })

  it("back-fills the FAQ block of an older store_location row", async () => {
    const stored = cloneDefaultSection("store_location") as unknown as Record<string, unknown>
    delete stored.faqSection
    query.mockResolvedValueOnce({
      rows: [{ section_key: "store_location", payload: stored, updated_by: null, updated_at: new Date(0) }],
    })
    const payload = await getCmsSectionPayload("store_location")
    expect(payload.faqSection).toEqual(cloneDefaultSection("store_location").faqSection)
  })

  it("falls back to the default when the row is missing or the database fails", async () => {
    query.mockResolvedValueOnce({ rows: [] })
    expect((await getCmsSection("trust_pillars")).payload).toEqual(cloneDefaultSection("trust_pillars"))

    query.mockRejectedValueOnce(new Error("connection refused"))
    const rec = await getCmsSection("trust_pillars")
    expect(rec.updatedAt).toBeNull()
    expect(warn).toHaveBeenCalled()
  })

  it("loads every section for the overview", async () => {
    query.mockResolvedValue({ rows: [] })
    expect(await getAllCmsSections()).toHaveLength(CMS_SECTION_KEYS.length)

    const articles = { total: 2, published: 1, draft: 1 } as unknown as Parameters<typeof buildCmsOverview>[0]
    const overview = await buildCmsOverview(articles)
    expect(overview.sections).toHaveLength(CMS_SECTION_KEYS.length)
    expect(overview.articles).toBe(articles)
  })

  it("upserts a section and returns the stored row", async () => {
    const payload = cloneDefaultSection("top_utility_bar")
    query.mockResolvedValueOnce({
      rows: [{ section_key: "top_utility_bar", payload, updated_by: "admin@interdispo.id", updated_at: null }],
    })
    const rec = await upsertCmsSection("top_utility_bar", payload, "admin@interdispo.id")
    expect(rec.updatedAt).toBeNull()
    expect(query.mock.calls[0][1]).toEqual(["top_utility_bar", JSON.stringify(payload), "admin@interdispo.id"])
  })
})

describe("summarizeSection", () => {
  it("counts top utility bar items and honours the enabled flag", () => {
    const s = summarizeSection(record("top_utility_bar", { enabled: false, items: [{ isActive: true }, { isActive: false }] }))
    expect(s).toMatchObject({ activeCount: 1, totalCount: 2, isEnabled: false, updatedAt: "" })
  })

  it("enables the hero slider only with an active slide", () => {
    expect(summarizeSection(record("hero_slider", { slides: [{ isActive: false }] })).isEnabled).toBe(false)
    expect(summarizeSection(record("hero_slider", { slides: [{}] })).isEnabled).toBe(true)
  })

  it("sizes best deals by selection mode", () => {
    const manual = summarizeSection(record("best_deals", { enabled: true, selectionMode: "manual", productIds: ["a", "b"], maxItems: 8 }))
    expect(manual).toMatchObject({ activeCount: 2, totalCount: 2 })
    const auto = summarizeSection(record("best_deals", { enabled: false, selectionMode: "auto", productIds: [], maxItems: 8 }))
    expect(auto).toMatchObject({ activeCount: 0, totalCount: 8, isEnabled: false })
  })

  it("counts store guarantees and generic item lists", () => {
    const loc = summarizeSection(record("store_location", { guaranteesSection: { items: [{}, {}, {}] } }))
    expect(loc).toMatchObject({ activeCount: 3, totalCount: 3, isEnabled: true })
    const generic = summarizeSection(record("trust_pillars", { items: [{ isActive: false }] }))
    expect(generic).toMatchObject({ activeCount: 0, totalCount: 1, isEnabled: false })
    expect(summarizeSection(record("trust_pillars", {})).totalCount).toBe(0)
  })
})
