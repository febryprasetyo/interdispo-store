import { describe, expect, it } from "vitest"
import { parseProductSearchParams, productQueryToSearchParams } from "@/lib/api/product-query"

describe("productQueryToSearchParams", () => {
  it("emits nothing for defaults", () => {
    expect(productQueryToSearchParams().toString()).toBe("")
    expect(productQueryToSearchParams({ sort: "popular", offset: 0, minPrice: 0 }).toString()).toBe("")
  })

  it("serializes every filter with backend names", () => {
    const params = productQueryToSearchParams({
      kategori: "alat-kesehatan",
      q: "  tensimeter ",
      izin: "akd",
      inStock: true,
      minPrice: 10000,
      maxPrice: 500000,
      sort: "price-asc",
      limit: 24,
      offset: 48,
    })
    expect(Object.fromEntries(params)).toEqual({
      kategori: "alat-kesehatan",
      q: "tensimeter",
      izin: "akd",
      inStock: "true",
      minPrice: "10000",
      maxPrice: "500000",
      sort: "price-asc",
      limit: "24",
      offset: "48",
    })
  })
})

describe("parseProductSearchParams", () => {
  it("round-trips the serialized query", () => {
    const opts = { kategori: "masker", q: "n95", izin: "akl" as const, inStock: true, minPrice: 1, maxPrice: 9, sort: "newest" as const, limit: 12, offset: 24 }
    expect(parseProductSearchParams(productQueryToSearchParams(opts))).toEqual(opts)
  })

  it("accepts legacy parameter names", () => {
    const parsed = parseProductSearchParams(
      new URLSearchParams("categorySlug=masker&search=n95&akdOnly=true&inStockOnly=true")
    )
    expect(parsed).toMatchObject({ kategori: "masker", q: "n95", izin: "akd", inStock: true })
  })

  it("rejects unknown sort, invalid izin and negative or non-numeric numbers", () => {
    const parsed = parseProductSearchParams(
      new URLSearchParams("sort=drop-table&izin=xyz&minPrice=-5&maxPrice=abc&limit=")
    )
    expect(parsed.sort).toBeUndefined()
    expect(parsed.izin).toBeUndefined()
    expect(parsed.minPrice).toBeUndefined()
    expect(parsed.maxPrice).toBeUndefined()
    expect(parsed.limit).toBeUndefined()
  })

  it("caps the search term at 100 characters", () => {
    expect(parseProductSearchParams(new URLSearchParams(`q=${"a".repeat(250)}`)).q).toHaveLength(100)
  })
})
