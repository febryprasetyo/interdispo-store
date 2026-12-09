import { beforeEach, describe, expect, it, vi } from "vitest"

const getProducts = vi.fn()
vi.mock("@/lib/api/server", () => ({ storefrontServerApi: { getProducts: (...a: unknown[]) => getProducts(...a) } }))

import { loadCatalogProducts } from "@/lib/catalog/catalog-products"

describe("loadCatalogProducts", () => {
  beforeEach(() => {
    getProducts.mockReset()
  })

  it("returns products and failed=false on success", async () => {
    getProducts.mockResolvedValue({ products: [{ id: "p1" }], count: 1, limit: 100, offset: 0 })
    const r = await loadCatalogProducts("sort=newest", "masker")
    expect(r).toEqual({ products: [{ id: "p1" }], failed: false })
  })

  it("flags failed=true with no products when the API rejects", async () => {
    getProducts.mockRejectedValue(new Error("backend down"))
    const r = await loadCatalogProducts("", "masker")
    expect(r).toEqual({ products: [], failed: true })
  })
})
