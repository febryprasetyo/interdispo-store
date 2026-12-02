import { filterAndSortProducts, parseProductQuery } from "../../src/lib/catalog/product-filters"
import type { StorefrontProduct } from "../../src/lib/cms/catalog-types"

function p(id: string, o: Partial<StorefrontProduct> = {}): StorefrontProduct {
  return {
    id,
    slug: id,
    sku: `SKU-${id}`,
    title: `Produk ${id}`,
    shortName: id,
    categoryId: "cat-apd-proteksi",
    categorySlug: "apd-proteksi",
    categoryName: "APD & Proteksi",
    price: 10000,
    stock: 5,
    metadata: { nie_akd_akl: "AKD 123", kemasan_unit: "Box", brand: "INTERDISPO", requires_unboxing_video: true },
    weightGrams: 100,
    dimensionsCm: "",
    description: "",
    imageUrl: "/a.jpg",
    images: ["/a.jpg"],
    clinicalSpecs: [],
    ...o,
  }
}

// Catalog order = creation order (oldest first), as loaded from the database.
const catalog = [
  p("a", { price: 30000, isBestSeller: true, title: "Masker Medis 3-Ply", discountPercent: 10 }),
  p("b", { price: 15000, categorySlug: "infusi-injeksi", categoryName: "Infusi & Injeksi", metadata: { nie_akd_akl: "AKL 20901", kemasan_unit: "Box", brand: "X", requires_unboxing_video: true } }),
  p("c", { price: 50000, stock: 0, discountPercent: 40, shortName: "Kasa Steril" }),
  p("d", { price: 5000, sku: "IDP-LAB-009", isBestSeller: true }),
  p("e", { price: 22000, discountPercent: 20 }),
]
const ids = (list: StorefrontProduct[]) => list.map((x) => x.id)

describe("parseProductQuery", () => {
  test("accepts new and legacy parameter names", () => {
    expect(parseProductQuery({ kategori: "apd-proteksi", q: "masker", izin: "akl", inStock: "true", sort: "discount" })).toMatchObject({
      kategori: "apd-proteksi",
      q: "masker",
      izin: "akl",
      inStock: true,
      sort: "discount",
    })
    expect(parseProductQuery({ categorySlug: "lab", search: "swab", akdOnly: "true", inStockOnly: "true" })).toMatchObject({
      kategori: "lab",
      q: "swab",
      izin: "akd",
      inStock: true,
    })
  })

  test("clamps limit/offset, trims q to 100 chars, ignores invalid values", () => {
    const parsed = parseProductQuery({ limit: "500", offset: "-3", q: "x".repeat(150), sort: "weird", izin: "zzz", minPrice: "abc" })
    expect(parsed.limit).toBe(100)
    expect(parsed.offset).toBe(0)
    expect(parsed.q?.length).toBe(100)
    expect(parsed.sort).toBe("popular")
    expect(parsed.izin).toBeUndefined()
    expect(parsed.minPrice).toBeUndefined()
    expect(parseProductQuery({}).limit).toBe(48)
  })
})

describe("filterAndSortProducts", () => {
  test("filters by category, permit type, stock and price range", () => {
    expect(ids(filterAndSortProducts(catalog, parseProductQuery({ kategori: "infusi-injeksi" })).products)).toEqual(["b"])
    expect(ids(filterAndSortProducts(catalog, parseProductQuery({ izin: "akl" })).products)).toEqual(["b"])
    expect(ids(filterAndSortProducts(catalog, parseProductQuery({ inStock: "true", sort: "price-asc" })).products)).toEqual(["d", "b", "e", "a"])
    expect(ids(filterAndSortProducts(catalog, parseProductQuery({ minPrice: "15000", maxPrice: "30000", sort: "price-asc" })).products)).toEqual(["b", "e", "a"])
  })

  test("search matches title, short name, SKU, permit number and category name (case-insensitive)", () => {
    const q = (text: string) => ids(filterAndSortProducts(catalog, parseProductQuery({ q: text, sort: "price-asc" })).products)
    expect(q("masker")).toEqual(["a"])
    expect(q("kasa steril")).toEqual(["c"])
    expect(q("idp-lab-009")).toEqual(["d"])
    expect(q("akl 20901")).toEqual(["b"])
    expect(q("infusi")).toEqual(["b"])
  })

  test("sorts: popular = best sellers first then newest; discount; prices; newest", () => {
    const s = (sort: string) => ids(filterAndSortProducts(catalog, parseProductQuery({ sort })).products)
    expect(s("popular")).toEqual(["d", "a", "e", "c", "b"])
    expect(s("discount")).toEqual(["c", "e", "a", "d", "b"])
    expect(s("price-asc")).toEqual(["d", "b", "e", "a", "c"])
    expect(s("price-desc")).toEqual(["c", "a", "e", "b", "d"])
    expect(s("newest")).toEqual(["e", "d", "c", "b", "a"])
  })

  test("paginates after filtering and reports the total count", () => {
    const result = filterAndSortProducts(catalog, parseProductQuery({ sort: "price-asc", limit: "2", offset: "1" }))
    expect(ids(result.products)).toEqual(["b", "e"])
    expect(result.count).toBe(5)
    expect(result.limit).toBe(2)
    expect(result.offset).toBe(1)
  })
})
