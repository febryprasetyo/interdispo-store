import { mapProductRow, type ProductRow } from "../../src/lib/cms/catalog-queries"

function row(o: Partial<ProductRow> = {}): ProductRow {
  return {
    id: "prod_1",
    handle: "masker",
    title: "Masker Medis",
    description: "Deskripsi",
    thumbnail: null,
    weight: 120,
    metadata: { short_name: "Masker", kemasan_unit: "Box 50", nie_akd_akl: "AKD 1", storage_guide: "Simpan kering", warranty_policy: "Garansi", material: "Non-woven" },
    cat_handle: "apd-proteksi",
    cat_name: "APD & Proteksi",
    images: ["/img/1.jpg", "/img/2.jpg"],
    variants: [{ id: "var_1", title: "Standar", sku: "SKU-1", metadata: { price: 9000, stock: 7, original_price: 12000 }, amount: 10000, stock: 25 }],
    ...o,
  }
}

describe("mapProductRow", () => {
  test("Medusa price & inventory win over metadata; compare-at stays from metadata", () => {
    const p = mapProductRow(row())
    expect(p.price).toBe(10000)
    expect(p.stock).toBe(25)
    expect(p.originalPrice).toBe(12000)
    expect(p.discountPercent).toBe(17)
    expect(p.variants).toBeUndefined()
  })

  test("falls back to metadata when Medusa price/inventory are missing", () => {
    const p = mapProductRow(row({ variants: [{ id: "v", title: "S", sku: "S", metadata: { price: 9000, stock: 7 }, amount: null, stock: null }] }))
    expect(p.price).toBe(9000)
    expect(p.stock).toBe(7)
  })

  test("images keep rank order; imageUrl is the first; thumbnail/metadata fallback when empty", () => {
    expect(mapProductRow(row()).images).toEqual(["/img/1.jpg", "/img/2.jpg"])
    expect(mapProductRow(row()).imageUrl).toBe("/img/1.jpg")
    const fallback = mapProductRow(row({ images: [], thumbnail: null, metadata: { image_url: "/meta.jpg" } }))
    expect(fallback.images).toEqual(["/meta.jpg"])
  })

  test("maps seo_title / seo_description; blank or absent is undefined", () => {
    const p = mapProductRow(row({ metadata: { seo_title: "Judul SEO", seo_description: "Deskripsi SEO" } }))
    expect(p.seoTitle).toBe("Judul SEO")
    expect(p.seoDescription).toBe("Deskripsi SEO")
    const blank = mapProductRow(row({ metadata: { seo_title: "   ", seo_description: "" } }))
    expect(blank.seoTitle).toBeUndefined()
    expect(blank.seoDescription).toBeUndefined()
    expect(mapProductRow(row()).seoTitle).toBeUndefined()
  })

  test("exposes storefront fields and never rating", () => {
    const p = mapProductRow(row())
    expect(p.shortName).toBe("Masker")
    expect(p.storageGuide).toBe("Simpan kering")
    expect(p.warrantyPolicy).toBe("Garansi")
    expect(p.material).toBe("Non-woven")
    expect("rating" in p).toBe(false)
    expect("reviewCount" in p).toBe(false)
  })

  test("multi-variant: product price = cheapest variant, stock = sum, variant ids kept", () => {
    const p = mapProductRow(
      row({
        variants: [
          { id: "v1", title: "M", sku: "M", metadata: {}, amount: 20000, stock: 3 },
          { id: "v2", title: "L", sku: "L", metadata: {}, amount: 18000, stock: 4 },
        ],
      })
    )
    expect(p.price).toBe(18000)
    expect(p.stock).toBe(7)
    expect(p.variants?.map((v) => v.id)).toEqual(["v1", "v2"])
  })

  test("populates soldCount from metadata.sold_count and leaves undefined when unset", () => {
    expect(mapProductRow(row()).soldCount).toBeUndefined()
    expect(mapProductRow(row({ metadata: { sold_count: 42 } })).soldCount).toBe(42)
    expect(mapProductRow(row({ metadata: { sold_count: "15" } })).soldCount).toBe(15)
  })

  it("exposes the variant behind the top-level price, also when it has no SKU", () => {
    const p = mapProductRow(
      row({
        variants: [
          { id: "v_big", title: "5 ml", sku: null, metadata: {}, amount: 76000, stock: 3 },
          { id: "v_small", title: "1 ml", sku: null, metadata: {}, amount: 47500, stock: 4 },
        ],
      } as never)
    )
    expect(p.sku).toBe("")
    expect(p.variantId).toBe("v_small")
    expect(p.variants?.map((v) => v.id)).toEqual(["v_big", "v_small"])
  })
})
