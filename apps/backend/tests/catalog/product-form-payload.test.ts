import {
  buildProductPayloads,
  extractProductInitialData,
  type BuildProductPayloadInput,
} from "../../src/admin/components/product-form/build-product-payload"
import { INITIAL_PRODUCT_FIELDS } from "../../src/admin/components/product-form/constants"

function input(overrides: Partial<BuildProductPayloadInput["fields"]> = {}, preserved: Record<string, unknown> = {}): BuildProductPayloadInput {
  return {
    targetStatus: "published",
    fields: { ...INITIAL_PRODUCT_FIELDS, title: "Masker Medis 3-Ply Earloop Box 50", singlePrice: "29000", singleSku: "IDP-APD-001", ...overrides },
    images: ["/images/prod-mask.jpg"],
    multiVariant: false,
    singleVariantMetadata: {},
    variantRows: [],
    specs: [],
    preservedMetadata: preserved,
    categories: [],
    defaultSalesChannelId: "sc_1",
    defaultShippingProfileId: null,
  }
}

function metadataOf(result: ReturnType<typeof buildProductPayloads>) {
  if (!result.ok) throw new Error(result.error)
  return result.createPayload.metadata as Record<string, unknown>
}

describe("product form payload: storefront fields", () => {
  test("short name defaults to the product title", () => {
    expect(metadataOf(buildProductPayloads(input())).short_name).toBe("Masker Medis 3-Ply Earloop Box 50")
  })

  test("short name uses the trimmed custom value when provided", () => {
    expect(metadataOf(buildProductPayloads(input({ shortName: "  Masker 3-Ply Earloop  " }))).short_name).toBe("Masker 3-Ply Earloop")
  })

  test("seo fields are trimmed into metadata; blank drops the key on create", () => {
    const meta = metadataOf(buildProductPayloads(input({ seoTitle: "  X ", seoDescription: " Deskripsi " })))
    expect(meta.seo_title).toBe("X")
    expect(meta.seo_description).toBe("Deskripsi")
    const blank = metadataOf(buildProductPayloads(input({ seoTitle: "", seoDescription: "  " }, { seo_title: "old" })))
    expect("seo_title" in blank).toBe(false)
    expect("seo_description" in blank).toBe(false)
  })

  test("update payload sends empty string for blank seo fields so Medusa clears the saved value", () => {
    const result = buildProductPayloads(input({ seoTitle: "", seoDescription: "Baru" }, { seo_title: "old" }))
    if (!result.ok) throw new Error(result.error)
    const meta = result.updatePayload.metadata as Record<string, unknown>
    expect(meta.seo_title).toBe("")
    expect(meta.seo_description).toBe("Baru")
  })

  test("edit mode maps seo metadata back to form fields", () => {
    const data = extractProductInitialData({
      id: "prod_1",
      title: "Masker",
      metadata: { seo_title: "Judul SEO", seo_description: "Desk" },
    } as never)
    expect(data.fields.seoTitle).toBe("Judul SEO")
    expect(data.fields.seoDescription).toBe("Desk")
  })

  test("promo & best-seller flags are written as booleans", () => {
    const meta = metadataOf(buildProductPayloads(input({ isBestDeal: true, isBestSeller: false })))
    expect(meta.is_best_deal).toBe(true)
    expect(meta.is_best_seller).toBe(false)
  })

  test("unrelated preserved metadata is kept", () => {
    const meta = metadataOf(buildProductPayloads(input({}, { legacy_note: "keep", is_best_deal: true })))
    expect(meta.legacy_note).toBe("keep")
    expect(meta.is_best_deal).toBe(false)
  })

  test("update payload carries the same metadata", () => {
    const result = buildProductPayloads(input({ shortName: "Masker", isBestSeller: true }))
    if (!result.ok) throw new Error(result.error)
    const meta = result.updatePayload.metadata as Record<string, unknown>
    expect(meta.short_name).toBe("Masker")
    expect(meta.is_best_seller).toBe(true)
  })

  test("edit mode loads short name and flags from metadata", () => {
    const data = extractProductInitialData({
      id: "prod_1",
      title: "Masker Medis",
      handle: "masker-medis",
      metadata: { short_name: "Masker", is_best_deal: true, is_best_seller: "true" },
      variants: [],
    } as unknown as Parameters<typeof extractProductInitialData>[0])
    expect(data.fields.shortName).toBe("Masker")
    expect(data.fields.isBestDeal).toBe(true)
    expect(data.fields.isBestSeller).toBe(true)
  })

  test("storage_guide and warranty_policy are not sent on create or update", () => {
    const result = buildProductPayloads(
      input({}, { storage_guide: "legacy storage", warranty_policy: "legacy warranty" })
    )
    if (!result.ok) throw new Error(result.error)
    const createMeta = result.createPayload.metadata as Record<string, unknown>
    const updateMeta = result.updatePayload.metadata as Record<string, unknown>
    expect("storage_guide" in createMeta).toBe(false)
    expect("warranty_policy" in createMeta).toBe(false)
    expect("storage_guide" in updateMeta).toBe(false)
    expect("warranty_policy" in updateMeta).toBe(false)
  })
})
