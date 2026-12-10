import type { Pool } from "pg"
import { DEFAULT_CATEGORY_STYLE, buildNormalizationReport } from "../../src/lib/catalog-normalize/report"

type Rows = Record<string, unknown>[]

/** Fake pool that answers each report query by a distinctive SQL fragment. */
function makePool(answers: Array<[string, Rows]>) {
  const calls: string[] = []
  const pool = {
    query: jest.fn(async (sql: string) => {
      calls.push(sql)
      const hit = answers.find(([needle]) => sql.includes(needle))
      return { rows: hit ? hit[1] : [] }
    }),
  } as unknown as Pool
  return { pool, calls }
}

describe("buildNormalizationReport", () => {
  it("maps every finding and lists anomalies", async () => {
    const deletedAt = new Date("2026-12-01T00:00:00.000Z")
    const { pool } = makePool([
      ["FROM stock_location ORDER BY", [
        { id: "sloc_1", name: "Gudang Rawagelam", deleted_at: null },
        { id: "sloc_old", name: "Gudang Lama", deleted_at: deletedAt },
      ]],
      ["FROM store WHERE", [{ default_sales_channel_id: "sc_1", default_location_id: "sloc_1" }]],
      ["FROM sales_channel_stock_location", [{ n: "1" }]],
      ["product_variant_price_set", [
        { id: "var_1", sku: "SKU-1", handle: "masker", metadata: { price: "15000" } },
        { id: "var_2", sku: null, handle: "kasa", metadata: null },
      ]],
      ["product_variant_inventory_item pvii", [
        { id: "var_3", sku: "SKU-3", handle: "sarung-tangan", item_id: "iitem_3" },
        { id: "var_4", sku: null, handle: "kateter", item_id: null },
      ]],
      ["FROM inventory_level il WHERE il.inventory_item_id", [{ id: "iitem_9", sku: "SKU-9", stock: "12" }]],
      ["sl.deleted_at IS NOT NULL", [{ n: "3" }]],
      ["FROM product_sales_channel", [{ id: "prod_1", handle: "masker" }]],
      ["publishable_api_key_sales_channel", [{ id: "apk_1", title: "Storefront" }]],
      ["FROM image i", [
        { id: "prod_2", handle: "kasa", image_url: null },
        { id: "prod_3", handle: "plester", image_url: "/media/p.jpg" },
      ]],
      ["FROM product_category", [{ id: "pcat_1", handle: "lab-rapid-test" }]],
      ["pv.sku IS NULL OR pv.sku = ''", [{ handle: "kasa", title: "Default" }]],
    ])

    const report = await buildNormalizationReport(pool)

    expect(report.stockLocation).toEqual({
      active: [{ id: "sloc_1", name: "Gudang Rawagelam" }],
      deleted: [{ id: "sloc_old", name: "Gudang Lama", deletedAt: deletedAt.toISOString() }],
      storeDefaultLocationId: "sloc_1",
    })
    expect(report.defaultSalesChannelId).toBe("sc_1")
    expect(report.salesChannelLinkedToLocation).toBe(true)
    expect(report.variantsWithoutPrice).toEqual([
      { variantId: "var_1", sku: "SKU-1", product: "masker", metadataPrice: 15000 },
      { variantId: "var_2", sku: null, product: "kasa", metadataPrice: null },
    ])
    expect(report.variantsWithoutInventoryLink[1]).toEqual({
      variantId: "var_4",
      sku: null,
      product: "kateter",
      inventoryItemId: null,
    })
    expect(report.inventoryItemsWithoutLevel).toEqual([
      { inventoryItemId: "iitem_9", sku: "SKU-9", metadataStock: 12 },
    ])
    expect(report.levelsAtDeletedLocation).toBe(3)
    expect(report.productsOutsideSalesChannel).toEqual([{ productId: "prod_1", handle: "masker" }])
    expect(report.publishableKeysWithoutChannel).toEqual([{ id: "apk_1", title: "Storefront" }])
    expect(report.productsWithoutImages).toHaveLength(2)
    expect(report.categoriesWithoutStyle).toEqual([{ categoryId: "pcat_1", handle: "lab-rapid-test" }])
    expect(report.anomalies).toEqual([
      "Varian tanpa SKU: kasa / Default",
      "Varian tanpa harga Medusa maupun metadata.price: kasa (tanpa SKU)",
      "Tidak ada inventory item dengan SKU yang sama: kateter (tanpa SKU)",
      "Produk tanpa gambar sama sekali: kasa",
    ])
  })

  it("skips sales-channel queries when the store has no default channel", async () => {
    const { pool, calls } = makePool([
      ["FROM store WHERE", [{ default_sales_channel_id: null, default_location_id: null }]],
    ])

    const report = await buildNormalizationReport(pool)

    expect(report.defaultSalesChannelId).toBeNull()
    expect(report.salesChannelLinkedToLocation).toBe(false)
    expect(report.productsOutsideSalesChannel).toEqual([])
    expect(report.levelsAtDeletedLocation).toBe(0)
    expect(report.anomalies).toEqual([])
    expect(calls.some((sql) => sql.includes("sales_channel_stock_location"))).toBe(false)
    expect(calls.some((sql) => sql.includes("FROM product_sales_channel"))).toBe(false)
  })

  it("defines a style for every seeded category", () => {
    for (const style of Object.values(DEFAULT_CATEGORY_STYLE)) {
      expect(style.accent_color).toMatch(/^#[0-9A-F]{6}$/)
      expect(style.icon_name.length).toBeGreaterThan(0)
    }
  })
})
