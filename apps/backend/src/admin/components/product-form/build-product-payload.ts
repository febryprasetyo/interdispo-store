import {
  DEFAULT_STORAGE_GUIDE,
  DEFAULT_WARRANTY_POLICY,
  parseNumberOrNull,
  slugifyHandle,
  uid,
  validateCompareAtPrice,
} from "./constants"
import type {
  ActiveVariantPayload,
  ProductApiDetail,
  ProductApiVariant,
  ProductCategoryOption,
  ProductFormFields,
  SpecRow,
  VariantRow,
} from "./types"

export interface BuildProductPayloadInput {
  targetStatus: "published" | "draft"
  fields: ProductFormFields
  images: string[]
  multiVariant: boolean
  singleVariantId?: string
  singleVariantMetadata: Record<string, unknown>
  variantRows: VariantRow[]
  specs: SpecRow[]
  preservedMetadata: Record<string, unknown>
  categories: ProductCategoryOption[]
  defaultSalesChannelId: string | null
  defaultShippingProfileId: string | null
}

export type BuildProductPayloadResult =
  | { ok: false; error: string }
  | {
      ok: true
      activeVariants: ActiveVariantPayload[]
      createPayload: Record<string, unknown>
      updatePayload: Record<string, unknown>
    }

function buildVariantMeta(v: ActiveVariantPayload): Record<string, unknown> {
  return {
    ...v.preservedMetadata,
    price: v.price,
    original_price: v.compareAtPrice > 0 ? v.compareAtPrice : null,
    compare_at_price: v.compareAtPrice > 0 ? v.compareAtPrice : null,
    discount_percent: v.discountPercent,
  }
}

/**
 * Validate form fields and build Medusa Admin create/update payloads.
 */
export function buildProductPayloads(
  input: BuildProductPayloadInput
): BuildProductPayloadResult {
  const { fields } = input
  const cleanTitle = fields.title.trim()
  if (!cleanTitle) {
    return { ok: false, error: "Judul Produk wajib diisi." }
  }

  const cleanHandle = fields.handle.trim() || slugifyHandle(cleanTitle)
  if (!cleanHandle) {
    return { ok: false, error: "URL Handle produk tidak valid." }
  }

  const activeVariants: ActiveVariantPayload[] = input.multiVariant
    ? input.variantRows
        .filter(
          (v) =>
            v.title.trim().length > 0 ||
            v.sku.trim().length > 0 ||
            v.price.trim().length > 0
        )
        .map((v) => {
          const check = validateCompareAtPrice(v.price, v.compareAtPrice)
          return {
            existingId: v.existingId,
            title: v.title.trim() || "Standar",
            sku: v.sku.trim() || undefined,
            price: check.priceNum,
            compareAtPrice: check.compareNum,
            discountPercent: check.discountPercent,
            compareValidation: check,
            preservedMetadata: v.preservedMetadata || {},
          }
        })
    : [
        (() => {
          const check = validateCompareAtPrice(
            fields.singlePrice,
            fields.compareAtPrice
          )
          return {
            existingId: input.singleVariantId,
            title: "Standar",
            sku: fields.singleSku.trim() || undefined,
            price: check.priceNum,
            compareAtPrice: check.compareNum,
            discountPercent: check.discountPercent,
            compareValidation: check,
            preservedMetadata: input.singleVariantMetadata,
          }
        })(),
      ]

  if (activeVariants.length === 0) {
    return { ok: false, error: "Minimal 1 varian produk harus diisi." }
  }

  for (const v of activeVariants) {
    if (!v.compareValidation.isValid) {
      const msg = input.multiVariant
        ? `Varian "${v.title}": ${v.compareValidation.error}`
        : v.compareValidation.error || "Harga coret tidak valid."
      return { ok: false, error: msg }
    }
  }

  const optName = input.multiVariant ? fields.optionTitle.trim() || "Varian" : "Varian"
  const cleanSpecs = input.specs
    .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
    .filter((s) => s.label.length > 0 && s.value.length > 0)

  const selectedCategory = input.categories.find((c) => c.id === fields.categoryId)
  const firstDiscountedVariant =
    activeVariants.find((v) => v.compareAtPrice > 0) || activeVariants[0]
  const comparePriceNum = firstDiscountedVariant?.compareAtPrice || 0

  const weightNum = parseNumberOrNull(fields.weight)
  const lengthNum = parseNumberOrNull(fields.lengthCm)
  const widthNum = parseNumberOrNull(fields.widthCm)
  const heightNum = parseNumberOrNull(fields.heightCm)
  const dimensionsString =
    lengthNum && widthNum && heightNum
      ? `${lengthNum} × ${widthNum} × ${heightNum} cm`
      : undefined

  const metadata: Record<string, unknown> = {
    ...input.preservedMetadata,
    short_name: fields.shortName.trim() || cleanTitle,
    is_best_deal: fields.isBestDeal,
    is_best_seller: fields.isBestSeller,
    nie_akd_akl: fields.nieAkdAkl.trim() || null,
    brand: fields.brand.trim() || null,
    kemasan_unit: fields.kemasanUnit.trim() || null,
    sterilitas: fields.sterilitas.trim() || "Non-Steril (Higienis)",
    material: fields.material.trim() || null,
    requires_unboxing_video: fields.requiresUnboxingVideo,
    specs: cleanSpecs,
    storage_guide: fields.storageGuide.trim() || DEFAULT_STORAGE_GUIDE,
    warranty_policy: fields.warrantyPolicy.trim() || DEFAULT_WARRANTY_POLICY,
    compare_at_price: comparePriceNum > 0 ? comparePriceNum : null,
    original_price: comparePriceNum > 0 ? comparePriceNum : null,
    discount_percent: firstDiscountedVariant?.discountPercent || 0,
    dimensions_cm: dimensionsString ?? input.preservedMetadata.dimensions_cm ?? null,
    image_url: input.images[0] || input.preservedMetadata.image_url || null,
    category_id: fields.categoryId || null,
    category_name:
      selectedCategory?.name || input.preservedMetadata.category_name || null,
  }

  // Blank SEO fields: drop the key from the create payload (and from any preserved
  // value), but send "" on update - Medusa v2 merges metadata and removes a key whose
  // value is an empty string, which is what clears a previously saved value.
  const seoMeta = [
    ["seo_title", fields.seoTitle.trim()],
    ["seo_description", fields.seoDescription.trim()],
  ] as const
  const updateMetadata: Record<string, unknown> = { ...metadata }
  for (const [key, value] of seoMeta) {
    if (value) {
      metadata[key] = value
      updateMetadata[key] = value
    } else {
      delete metadata[key]
      updateMetadata[key] = ""
    }
  }

  const optionValues = Array.from(new Set(activeVariants.map((v) => v.title)))
  const createPayload: Record<string, unknown> = {
    title: cleanTitle,
    subtitle: fields.subtitle.trim() || undefined,
    handle: cleanHandle,
    description: fields.description.trim() || undefined,
    status: input.targetStatus,
    discountable: fields.discountable,
    weight: weightNum ?? undefined,
    length: lengthNum ?? undefined,
    width: widthNum ?? undefined,
    height: heightNum ?? undefined,
    thumbnail: input.images[0] || undefined,
    images: input.images.map((url) => ({ url })),
    categories: fields.categoryId ? [{ id: fields.categoryId }] : [],
    collection_id: fields.collectionId || undefined,
    sales_channels: input.defaultSalesChannelId
      ? [{ id: input.defaultSalesChannelId }]
      : undefined,
    shipping_profile_id: input.defaultShippingProfileId || undefined,
    options: [{ title: optName, values: optionValues }],
    variants: activeVariants.map((v) => ({
      title: v.title,
      sku: v.sku,
      manage_inventory: true,
      options: { [optName]: v.title },
      prices: [{ amount: v.price, currency_code: "idr" }],
      metadata: buildVariantMeta(v),
    })),
    metadata,
  }

  const updatePayload: Record<string, unknown> = {
    title: cleanTitle,
    subtitle: fields.subtitle.trim() || null,
    handle: cleanHandle,
    description: fields.description.trim() || null,
    status: input.targetStatus,
    discountable: fields.discountable,
    weight: weightNum,
    length: lengthNum,
    width: widthNum,
    height: heightNum,
    thumbnail: input.images[0] || null,
    images: input.images.map((url) => ({ url })),
    categories: fields.categoryId ? [{ id: fields.categoryId }] : [],
    collection_id: fields.collectionId || null,
    metadata: updateMetadata,
  }

  return { ok: true, activeVariants, createPayload, updatePayload }
}

function getVariantIdrPrice(v: ProductApiVariant): string {
  const idr = (v.prices || []).find((p) => p.currency_code?.toLowerCase() === "idr")
  if (idr && typeof idr.amount === "number") return String(Math.round(idr.amount))
  const first = (v.prices || [])[0]
  if (first && typeof first.amount === "number") return String(Math.round(first.amount))
  if (v.metadata && typeof v.metadata.price === "number") {
    return String(Math.round(v.metadata.price))
  }
  return ""
}

function getVariantCompareAtPrice(v: ProductApiVariant): string {
  const vMeta = v.metadata || {}
  const raw = vMeta.original_price ?? vMeta.compare_at_price
  if (typeof raw === "number" && raw > 0) return String(Math.round(raw))
  if (typeof raw === "string" && raw.trim()) return raw.trim()
  return ""
}

/**
 * Normalize an API product detail record into initial form state for edit mode.
 */
export function extractProductInitialData(prod: ProductApiDetail) {
  const meta = (prod.metadata || {}) as Record<string, unknown>

  const collectedImages: string[] = []
  if (prod.thumbnail) collectedImages.push(prod.thumbnail)
  for (const img of prod.images || []) {
    if (img.url && !collectedImages.includes(img.url)) collectedImages.push(img.url)
  }
  if (collectedImages.length === 0 && typeof meta.image_url === "string" && meta.image_url.trim()) {
    collectedImages.push(meta.image_url.trim())
  }

  const variants = prod.variants || []
  const multiVariant = variants.length > 1
  const singleVariant = variants.length === 1 ? variants[0] : undefined

  let singleCompareAt = singleVariant ? getVariantCompareAtPrice(singleVariant) : ""
  if (!multiVariant && !singleCompareAt) {
    const fallbackCompare = meta.compare_at_price ?? meta.original_price
    if (typeof fallbackCompare === "number" && fallbackCompare > 0) {
      singleCompareAt = String(Math.round(fallbackCompare))
    } else if (typeof fallbackCompare === "string" && fallbackCompare.trim()) {
      singleCompareAt = fallbackCompare.trim()
    }
  }

  let l = prod.length != null ? String(prod.length) : ""
  let w = prod.width != null ? String(prod.width) : ""
  let h = prod.height != null ? String(prod.height) : ""
  if ((!l || !w || !h) && typeof meta.dimensions_cm === "string") {
    const parts = meta.dimensions_cm.match(/\d+(?:\.\d+)?/g)
    if (parts && parts.length >= 3) {
      l = l || parts[0]
      w = w || parts[1]
      h = h || parts[2]
    }
  }

  const mappedSpecs = Array.isArray(meta.specs)
    ? meta.specs
        .map((item) => {
          if (item && typeof item === "object") {
            const rec = item as Record<string, unknown>
            return {
              localId: uid("spec"),
              label: String(rec.label || rec.key || ""),
              value: String(rec.value || ""),
            }
          }
          return null
        })
        .filter((x): x is SpecRow => x !== null)
    : []

  const fields: ProductFormFields = {
    title: prod.title || "",
    shortName: typeof meta.short_name === "string" ? meta.short_name : "",
    seoTitle: typeof meta.seo_title === "string" ? meta.seo_title : "",
    seoDescription: typeof meta.seo_description === "string" ? meta.seo_description : "",
    subtitle: prod.subtitle || "",
    handle: prod.handle || "",
    description: prod.description || "",
    optionTitle: prod.options?.[0]?.title || "Varian",
    singlePrice: singleVariant ? getVariantIdrPrice(singleVariant) : "",
    compareAtPrice: singleCompareAt,
    singleSkuMode: "manual",
    singleSku: singleVariant?.sku || "",
    weight: prod.weight != null ? String(prod.weight) : "",
    lengthCm: l,
    widthCm: w,
    heightCm: h,
    categoryId:
      prod.categories?.[0]?.id ||
      (typeof meta.category_id === "string" ? meta.category_id : ""),
    collectionId: prod.collection_id || prod.collection?.id || "",
    discountable: typeof prod.discountable === "boolean" ? prod.discountable : true,
    nieAkdAkl: typeof meta.nie_akd_akl === "string" ? meta.nie_akd_akl : "",
    brand: typeof meta.brand === "string" ? meta.brand : "",
    kemasanUnit: typeof meta.kemasan_unit === "string" ? meta.kemasan_unit : "",
    sterilitas:
      typeof meta.sterilitas === "string" && meta.sterilitas.trim()
        ? meta.sterilitas
        : "Non-Steril (Higienis)",
    material: typeof meta.material === "string" ? meta.material : "",
    requiresUnboxingVideo:
      typeof meta.requires_unboxing_video === "boolean"
        ? meta.requires_unboxing_video
        : true,
    storageGuide:
      typeof meta.storage_guide === "string" && meta.storage_guide.trim()
        ? meta.storage_guide
        : DEFAULT_STORAGE_GUIDE,
    warrantyPolicy:
      typeof meta.warranty_policy === "string" && meta.warranty_policy.trim()
        ? meta.warranty_policy
        : DEFAULT_WARRANTY_POLICY,
    isBestDeal: meta.is_best_deal === true || meta.is_best_deal === "true",
    isBestSeller: meta.is_best_seller === true || meta.is_best_seller === "true",
  }

  return {
    meta,
    fields,
    images: collectedImages,
    originalVariantIds: variants.map((v) => v.id),
    multiVariant,
    variantRows: multiVariant
      ? variants.map((v) => ({
          localId: uid("var"),
          existingId: v.id,
          title: v.title || "Varian",
          skuMode: "manual" as const,
          sku: v.sku || "",
          price: getVariantIdrPrice(v),
          compareAtPrice: getVariantCompareAtPrice(v),
          preservedMetadata:
            v.metadata && typeof v.metadata === "object" ? v.metadata : {},
        }))
      : null,
    singleVariantId: singleVariant?.id,
    singleVariantMetadata:
      singleVariant?.metadata && typeof singleVariant.metadata === "object"
        ? singleVariant.metadata
        : {},
    specs:
      mappedSpecs.length > 0
        ? mappedSpecs
        : [{ localId: uid("spec"), label: "", value: "" }],
  }
}
