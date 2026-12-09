import { getPgPool } from "../db"
import { createCachedLoader } from "./catalog-cache"
import type { StorefrontCategory, StorefrontProduct, StorefrontProductVariant } from "./catalog-types"

const CATEGORY_ACCENTS: Record<string, { accentColor: string; iconName: string }> = {
  "infusi-injeksi": { accentColor: "#014EA2", iconName: "Syringe" },
  "respirasi-oksigen": { accentColor: "#048987", iconName: "Wind" },
  "wound-care-bedah": { accentColor: "#01244D", iconName: "Cross" },
  "kateter-perawatan": { accentColor: "#05B2B0", iconName: "Droplets" },
  "apd-proteksi": { accentColor: "#09ACE2", iconName: "ShieldCheck" },
  "lab-rapid-test": { accentColor: "#014EA2", iconName: "FlaskConical" },
}

const PRODUCTS_SQL = `
SELECT p.id, p.handle, p.title, p.description, p.thumbnail, p.weight, p.metadata,
  pc.handle AS cat_handle, pc.name AS cat_name,
  (SELECT COALESCE(json_agg(i.url ORDER BY i.rank ASC), '[]'::json) FROM image i WHERE i.product_id = p.id AND i.deleted_at IS NULL) AS images,
  COALESCE(json_agg(json_build_object(
    'id', pv.id, 'title', pv.title, 'sku', pv.sku, 'metadata', pv.metadata,
    'amount', (SELECT pr.amount FROM product_variant_price_set pvps
                 JOIN price pr ON pr.price_set_id = pvps.price_set_id AND pr.deleted_at IS NULL
                  AND pr.currency_code = 'idr' AND pr.price_list_id IS NULL
                WHERE pvps.variant_id = pv.id AND pvps.deleted_at IS NULL
                ORDER BY pr.min_quantity ASC NULLS FIRST LIMIT 1),
    'stock', (SELECT SUM(il.stocked_quantity - il.reserved_quantity) FROM product_variant_inventory_item pvii
                JOIN inventory_level il ON il.inventory_item_id = pvii.inventory_item_id AND il.deleted_at IS NULL
                JOIN stock_location sl ON sl.id = il.location_id AND sl.deleted_at IS NULL
               WHERE pvii.variant_id = pv.id AND pvii.deleted_at IS NULL)
  ) ORDER BY pv.variant_rank ASC NULLS LAST, pv.created_at ASC) FILTER (WHERE pv.id IS NOT NULL), '[]'::json) AS variants
FROM product p
LEFT JOIN LATERAL (
  SELECT c.handle, c.name FROM product_category_product pcp
  JOIN product_category c ON c.id = pcp.product_category_id AND c.deleted_at IS NULL
  WHERE pcp.product_id = p.id ORDER BY c.rank ASC LIMIT 1
) pc ON TRUE
LEFT JOIN product_variant pv ON pv.product_id = p.id AND pv.deleted_at IS NULL
WHERE p.deleted_at IS NULL AND p.status = 'published'
GROUP BY p.id, pc.handle, pc.name
ORDER BY p.created_at ASC`

const CATEGORIES_SQL = `
SELECT c.id, c.handle, c.name, c.description, c.metadata,
  COUNT(DISTINCT p.id)::int AS sku_count,
  COUNT(DISTINCT pv.id)::int AS variant_count
FROM product_category c
LEFT JOIN product_category_product pcp ON pcp.product_category_id = c.id
LEFT JOIN product p ON p.id = pcp.product_id AND p.deleted_at IS NULL AND p.status = 'published'
LEFT JOIN product_variant pv ON pv.product_id = p.id AND pv.deleted_at IS NULL
WHERE c.deleted_at IS NULL AND c.is_active = TRUE
GROUP BY c.id
ORDER BY c.rank ASC, c.name ASC`

type Meta = Record<string, unknown>

export interface RawVariant {
  id: string
  title: string | null
  sku: string | null
  metadata: Meta | null
  amount: number | string | null
  stock: number | string | null
}

export interface ProductRow {
  id: string
  handle: string
  title: string
  description: string | null
  thumbnail: string | null
  weight: number | string | null
  metadata: Meta | null
  cat_handle: string | null
  cat_name: string | null
  images: string[] | null
  variants: RawVariant[]
}

const num = (v: unknown): number | undefined => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN
  return Number.isFinite(n) ? n : undefined
}
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v : undefined)

function mapVariant(v: RawVariant, productMeta: Meta): StorefrontProductVariant {
  const meta = v.metadata ?? {}
  const price = num(v.amount) ?? num(meta.price) ?? 0
  const original = num(meta.original_price) ?? num(productMeta.compare_at_price)
  return {
    id: v.id,
    label: v.title ?? "Standar",
    sku: v.sku ?? "",
    price,
    originalPrice: original && original > price ? original : undefined,
    stock: Math.max(0, Math.floor(num(v.stock) ?? num(meta.stock) ?? 0)),
  }
}

function parseSpecs(raw: unknown): { label: string; value: string }[] {
  const list = typeof raw === "string" ? safeJson(raw) : raw
  if (!Array.isArray(list)) return []
  return list
    .map((s: Meta) => ({ label: str(s?.label) ?? "", value: str(s?.value) ?? "" }))
    .filter((s) => s.label && s.value)
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function mapProductRow(row: ProductRow): StorefrontProduct {
  const meta = row.metadata ?? {}
  const variants = (row.variants ?? []).map((v) => mapVariant(v, meta))
  const priced = variants.filter((v) => v.price > 0)
  const primary = priced.sort((a, b) => a.price - b.price)[0] ?? variants[0]
  const price = primary?.price ?? 0
  const originalPrice = primary?.originalPrice
  const discountPercent = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : undefined
  const images = (row.images ?? []).filter((u): u is string => typeof u === "string" && u.length > 0)
  // Tanpa foto contoh: bila produk belum punya foto, storefront menampilkan "Foto belum tersedia".
  const fallbackImage = row.thumbnail ?? str(meta.image_url)
  if (images.length === 0 && fallbackImage) images.push(fallbackImage)
  const catSlug = row.cat_handle ?? str(meta.category_id)?.replace(/^cat-/, "") ?? ""
  return {
    id: row.id,
    slug: row.handle,
    sku: primary?.sku ?? "",
    ...(primary?.id ? { variantId: primary.id } : {}),
    title: row.title,
    shortName: str(meta.short_name) ?? row.title,
    seoTitle: str(meta.seo_title),
    seoDescription: str(meta.seo_description),
    categoryId: catSlug ? `cat-${catSlug}` : "",
    categorySlug: catSlug,
    categoryName: row.cat_name ?? str(meta.category_name) ?? "",
    price,
    originalPrice,
    discountPercent: discountPercent && discountPercent > 0 ? discountPercent : undefined,
    stock: variants.reduce((sum, v) => sum + v.stock, 0),
    isBestDeal: meta.is_best_deal === true,
    isBestSeller: meta.is_best_seller === true,
    soldCount: num(meta.sold_count),
    metadata: {
      nie_akd_akl: str(meta.nie_akd_akl) ?? null,
      kemasan_unit: str(meta.kemasan_unit) ?? "",
      brand: str(meta.brand) ?? "",
      sterilitas: str(meta.sterilitas),
      requires_unboxing_video: meta.requires_unboxing_video !== false,
    },
    weightGrams: num(row.weight) ?? 0,
    dimensionsCm: str(meta.dimensions_cm) ?? "",
    description: row.description ?? "",
    imageUrl: images[0] ?? "",
    images,
    material: str(meta.material),
    storageGuide: str(meta.storage_guide),
    warrantyPolicy: str(meta.warranty_policy),
    clinicalSpecs: parseSpecs(meta.specs),
    variants: variants.length > 1 ? variants : undefined,
  }
}

const productsCache = createCachedLoader(async () => {
  const res = await getPgPool().query<ProductRow>(PRODUCTS_SQL)
  return res.rows.map(mapProductRow)
})

const categoriesCache = createCachedLoader(queryActiveCategories)

/**
 * Every published product (catalog is small; callers filter in memory). Served from a short cache
 * (see catalog-cache.ts); the array is a fresh copy, the product objects are shared and must not be mutated.
 */
export async function loadPublishedProducts(): Promise<StorefrontProduct[]> {
  return [...(await productsCache.get())]
}

export async function loadActiveCategories(): Promise<StorefrontCategory[]> {
  return [...(await categoriesCache.get())]
}

/** Drops cached catalog reads so the next request sees a just-saved change in this process. */
export function invalidateCatalogCache(): void {
  productsCache.invalidate()
  categoriesCache.invalidate()
}

export interface CategoryRow {
  id: string
  handle: string
  name: string
  description: string | null
  metadata: Record<string, unknown> | null
  sku_count: number
  variant_count: number
}

export function mapCategoryRow(r: CategoryRow): StorefrontCategory {
  return {
    id: `cat-${r.handle}`,
    slug: r.handle,
    name: r.name,
    description: r.description ?? "",
    skuCount: r.sku_count,
    variantCount: r.variant_count,
    accentColor: str(r.metadata?.accent_color) ?? CATEGORY_ACCENTS[r.handle]?.accentColor ?? "#014EA2",
    iconName: str(r.metadata?.icon_name) ?? CATEGORY_ACCENTS[r.handle]?.iconName ?? "Package",
    seoTitle: str(r.metadata?.seo_title),
    seoDescription: str(r.metadata?.seo_description),
    introText: str(r.metadata?.intro_text),
  }
}

async function queryActiveCategories(): Promise<StorefrontCategory[]> {
  const res = await getPgPool().query<CategoryRow>(CATEGORIES_SQL)
  return res.rows.map(mapCategoryRow)
}

/** Returns published products in the exact order of `ids` (unknown/unpublished ids skipped). */
export async function hydrateProductsByIds(ids: string[]): Promise<StorefrontProduct[]> {
  if (ids.length === 0) return []
  const all = await loadPublishedProducts()
  const byId = new Map(all.map((p) => [p.id, p]))
  return ids.map((id) => byId.get(id)).filter((p): p is StorefrontProduct => Boolean(p))
}
