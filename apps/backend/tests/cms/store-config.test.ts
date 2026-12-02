const mockQuery = jest.fn()
const mockEnsureCmsSeeded = jest.fn()

jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({ query: mockQuery }),
}))

jest.mock("../../src/lib/cms/sections-store", () => ({
  ensureCmsSeeded: (...args: unknown[]) => mockEnsureCmsSeeded(...args),
}))

import {
  DEFAULT_STORE_CONFIG,
  STORE_CONFIG_SECTION_KEY,
  getAdminStoreConfig,
  getPublicStoreConfig,
  normalizeStoreConfig,
  updateStoreConfig,
} from "../../src/lib/cms/store-config"

describe("store-config normalization & public loader", () => {
  beforeEach(() => {
    mockQuery.mockReset()
    mockEnsureCmsSeeded.mockReset()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test("DEFAULT_STORE_CONFIG matches baseline payment, shipping, and marketplace lists", () => {
    expect(DEFAULT_STORE_CONFIG.paymentMethods.length).toBe(8)
    expect(DEFAULT_STORE_CONFIG.shippingPartners.length).toBe(5)
    expect(DEFAULT_STORE_CONFIG.marketplaces.length).toBe(3)
    expect(DEFAULT_STORE_CONFIG.paymentMethods[0]).toEqual({
      id: "pay-qris",
      code: "qris",
      label: "QRIS",
      is_active: true,
      sort_order: 1,
    })
  })

  test("normalizeStoreConfig filters is_active === true and sorts by sort_order ASC", () => {
    const normalized = normalizeStoreConfig({
      paymentMethods: [
        { id: "p3", code: "va_bri", label: "BRI", is_active: true, sort_order: 3 },
        { id: "p_off", code: "ovo", label: "OVO", is_active: false, sort_order: 1 },
        { id: "p1", code: "qris", label: "QRIS", is_active: true, sort_order: 1 },
      ],
      shippingPartners: [
        { id: "s2", code: "grab", label: "Grab", is_active: true, sort_order: 5 },
        { id: "s_off", code: "paxel", label: "Paxel", is_active: false, sort_order: 1 },
        { id: "s1", code: "gojek", label: "Gojek", is_active: true, sort_order: 2 },
      ],
      marketplaces: [
        {
          id: "m2",
          code: "shopee",
          name: "Shopee",
          icon_url: "/images/mp-shopee.png",
          url: "https://shopee.co.id/interdispo",
          is_active: true,
          sort_order: 10,
        },
        {
          id: "m_off",
          code: "tokopedia",
          name: "Tokopedia",
          icon_url: "/images/mp-tokopedia.png",
          url: "https://www.tokopedia.com/interdispo",
          is_active: false,
          sort_order: 1,
        },
        {
          id: "m1",
          code: "tiktok_shop",
          name: "TikTok Shop",
          icon_url: "/images/mp-tiktok-shop.png",
          url: "https://shop.tiktok.com",
          is_active: true,
          sort_order: 2,
        },
      ],
    })

    expect(normalized.paymentMethods.map((i) => i.id)).toEqual(["p1", "p3"])
    expect(normalized.shippingPartners.map((i) => i.id)).toEqual(["s1", "s2"])
    expect(normalized.marketplaces.map((i) => i.id)).toEqual(["m1", "m2"])
  })

  test("getPublicStoreConfig auto-seeds ON CONFLICT DO NOTHING and filters/sorts DB payload", async () => {
    mockEnsureCmsSeeded.mockResolvedValue(undefined)
    mockQuery
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({
        rows: [
          {
            payload: {
              paymentMethods: [
                { id: "p2", code: "va_bca", label: "BCA", is_active: true, sort_order: 2 },
                { id: "p1", code: "qris", label: "QRIS", is_active: true, sort_order: 1 },
                { id: "p3", code: "ovo", label: "OVO", is_active: false, sort_order: 0 },
              ],
              shippingPartners: [{ id: "s1", code: "jne", label: "JNE", is_active: true, sort_order: 1 }],
              marketplaces: [],
            },
          },
        ],
      })

    const result = await getPublicStoreConfig()
    expect(mockQuery).toHaveBeenCalledTimes(2)
    expect(mockQuery.mock.calls[0][0]).toContain("ON CONFLICT (section_key) DO NOTHING")
    expect(mockQuery.mock.calls[0][1][0]).toBe(STORE_CONFIG_SECTION_KEY)
    expect(result.paymentMethods.map((i) => i.id)).toEqual(["p1", "p2"])
    expect(result.shippingPartners.map((i) => i.id)).toEqual(["s1"])
    expect(result.marketplaces).toEqual([])
  })

  test("getPublicStoreConfig falls back to baseline when database query throws", async () => {
    mockEnsureCmsSeeded.mockRejectedValue(new Error("db down"))
    jest.spyOn(console, "warn").mockImplementation(() => {})

    const result = await getPublicStoreConfig()
    expect(result.paymentMethods.length).toBe(8)
    expect(result.shippingPartners.length).toBe(5)
    expect(result.marketplaces.length).toBe(3)
  })

  test("getAdminStoreConfig preserves inactive items for admin editing", async () => {
    mockEnsureCmsSeeded.mockResolvedValue(undefined)
    mockQuery
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({
        rows: [
          {
            payload: {
              paymentMethods: [
                { id: "p1", code: "qris", label: "QRIS", is_active: false, sort_order: 2 },
                { id: "p2", code: "va_bca", label: "BCA", is_active: true, sort_order: 1 },
              ],
              shippingPartners: [],
              marketplaces: [],
            },
          },
        ],
      })

    const result = await getAdminStoreConfig()
    expect(result.paymentMethods.map((i) => i.id)).toEqual(["p2", "p1"])
    expect(result.paymentMethods.find((i) => i.id === "p1")?.is_active).toBe(false)
  })

  test("updateStoreConfig validates payload and upserts store_config with actorEmail", async () => {
    mockEnsureCmsSeeded.mockResolvedValue(undefined)
    const valid = JSON.parse(JSON.stringify(DEFAULT_STORE_CONFIG))
    valid.shippingPartners[0].is_active = false
    mockQuery.mockResolvedValueOnce({ rows: [{ payload: valid }] })

    const saved = await updateStoreConfig(valid, "admin@interdispo.id")
    expect(mockQuery).toHaveBeenCalledTimes(1)
    expect(mockQuery.mock.calls[0][1]).toEqual([
      STORE_CONFIG_SECTION_KEY,
      JSON.stringify(valid),
      "admin@interdispo.id",
    ])
    expect(saved.shippingPartners[0].is_active).toBe(false)
  })

  test("updateStoreConfig rejects unsafe marketplace URLs with 400 CmsStoreError", async () => {
    const invalid = JSON.parse(JSON.stringify(DEFAULT_STORE_CONFIG))
    invalid.marketplaces[0].url = "javascript:alert(1)"

    await expect(updateStoreConfig(invalid, "admin@interdispo.id")).rejects.toMatchObject({
      status: 400,
      code: "CMS_VALIDATION_FAILED",
    })
    expect(mockQuery).not.toHaveBeenCalled()
  })
})
