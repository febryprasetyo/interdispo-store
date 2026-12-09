import { mapCategoryRow, type CategoryRow } from "../../src/lib/cms/catalog-queries"

function row(o: Partial<CategoryRow> = {}): CategoryRow {
  return {
    id: "pcat_1",
    handle: "apd-proteksi",
    name: "APD & Proteksi",
    description: null,
    metadata: null,
    sku_count: 3,
    variant_count: 5,
    ...o,
  }
}

describe("mapCategoryRow", () => {
  test("maps SEO fields and intro text from metadata", () => {
    const c = mapCategoryRow(row({ metadata: { seo_title: "A", intro_text: "B" } }))
    expect(c.seoTitle).toBe("A")
    expect(c.introText).toBe("B")
    expect(c.seoDescription).toBeUndefined()
  })

  test("blank SEO values are treated as absent", () => {
    const c = mapCategoryRow(row({ metadata: { seo_title: "  ", seo_description: "", intro_text: 5 } }))
    expect(c.seoTitle).toBeUndefined()
    expect(c.seoDescription).toBeUndefined()
    expect(c.introText).toBeUndefined()
  })

  test("keeps existing fields", () => {
    const c = mapCategoryRow(row({ metadata: { accent_color: "#048987", icon_name: "Shield" }, description: "Desk" }))
    expect(c).toMatchObject({
      id: "cat-apd-proteksi", slug: "apd-proteksi", name: "APD & Proteksi", description: "Desk",
      skuCount: 3, variantCount: 5, accentColor: "#048987", iconName: "Shield",
    })
  })
})
