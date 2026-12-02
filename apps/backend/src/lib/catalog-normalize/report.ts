import type { Pool } from "pg"

/** Default storefront look per category slug (mirrors catalog-queries CATEGORY_ACCENTS). */
export const DEFAULT_CATEGORY_STYLE: Record<string, { accent_color: string; icon_name: string }> = {
  "infusi-injeksi": { accent_color: "#014EA2", icon_name: "Syringe" },
  "respirasi-oksigen": { accent_color: "#048987", icon_name: "Wind" },
  "wound-care-bedah": { accent_color: "#01244D", icon_name: "Cross" },
  "kateter-perawatan": { accent_color: "#05B2B0", icon_name: "Droplets" },
  "apd-proteksi": { accent_color: "#09ACE2", icon_name: "ShieldCheck" },
  "lab-rapid-test": { accent_color: "#014EA2", icon_name: "FlaskConical" },
}

export interface CatalogNormalizationReport {
  stockLocation: {
    active: Array<{ id: string; name: string }>
    deleted: Array<{ id: string; name: string; deletedAt: string }>
    storeDefaultLocationId: string | null
  }
  defaultSalesChannelId: string | null
  salesChannelLinkedToLocation: boolean
  variantsWithoutPrice: Array<{ variantId: string; sku: string | null; product: string; metadataPrice: number | null }>
  variantsWithoutInventoryLink: Array<{ variantId: string; sku: string | null; product: string; inventoryItemId: string | null }>
  inventoryItemsWithoutLevel: Array<{ inventoryItemId: string; sku: string | null; metadataStock: number | null }>
  levelsAtDeletedLocation: number
  productsOutsideSalesChannel: Array<{ productId: string; handle: string }>
  publishableKeysWithoutChannel: Array<{ id: string; title: string }>
  productsWithoutImages: Array<{ productId: string; handle: string; imageUrl: string | null }>
  categoriesWithoutStyle: Array<{ categoryId: string; handle: string }>
  anomalies: string[]
}

const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN
  return Number.isFinite(n) ? n : null
}

/** Read-only analysis of seeded catalog data versus native Medusa models. */
export async function buildNormalizationReport(pool: Pool): Promise<CatalogNormalizationReport> {
  const q = async <T>(sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows as T[]

  const locations = await q<{ id: string; name: string; deleted_at: Date | null }>(
    "SELECT id, name, deleted_at FROM stock_location ORDER BY created_at"
  )
  const [store] = await q<{ default_sales_channel_id: string | null; default_location_id: string | null }>(
    "SELECT default_sales_channel_id, default_location_id FROM store WHERE deleted_at IS NULL LIMIT 1"
  )
  const scId = store?.default_sales_channel_id ?? null

  const scLoc = scId
    ? await q<{ n: string }>(
        `SELECT COUNT(*)::text AS n FROM sales_channel_stock_location scl
           JOIN stock_location sl ON sl.id = scl.stock_location_id AND sl.deleted_at IS NULL
          WHERE scl.deleted_at IS NULL AND scl.sales_channel_id = $1`,
        [scId]
      )
    : [{ n: "0" }]

  const variantsWithoutPrice = await q<{ id: string; sku: string | null; handle: string; metadata: Record<string, unknown> | null }>(
    `SELECT pv.id, pv.sku, p.handle, pv.metadata FROM product_variant pv
       JOIN product p ON p.id = pv.product_id AND p.deleted_at IS NULL
      WHERE pv.deleted_at IS NULL AND NOT EXISTS (
        SELECT 1 FROM product_variant_price_set pvps
          JOIN price pr ON pr.price_set_id = pvps.price_set_id AND pr.deleted_at IS NULL AND pr.currency_code = 'idr'
         WHERE pvps.variant_id = pv.id AND pvps.deleted_at IS NULL)
      ORDER BY p.handle`
  )

  const variantsWithoutLink = await q<{ id: string; sku: string | null; handle: string; item_id: string | null }>(
    `SELECT pv.id, pv.sku, p.handle,
            (SELECT ii.id FROM inventory_item ii WHERE ii.deleted_at IS NULL AND ii.sku = pv.sku LIMIT 1) AS item_id
       FROM product_variant pv JOIN product p ON p.id = pv.product_id AND p.deleted_at IS NULL
      WHERE pv.deleted_at IS NULL AND pv.manage_inventory = TRUE AND NOT EXISTS (
        SELECT 1 FROM product_variant_inventory_item pvii WHERE pvii.variant_id = pv.id AND pvii.deleted_at IS NULL)
      ORDER BY p.handle`
  )

  const itemsWithoutLevel = await q<{ id: string; sku: string | null; stock: unknown }>(
    `SELECT ii.id, ii.sku,
            (SELECT pv.metadata->>'stock' FROM product_variant pv WHERE pv.sku = ii.sku AND pv.deleted_at IS NULL LIMIT 1) AS stock
       FROM inventory_item ii
      WHERE ii.deleted_at IS NULL AND NOT EXISTS (
        SELECT 1 FROM inventory_level il WHERE il.inventory_item_id = ii.id AND il.deleted_at IS NULL)`
  )

  const [levelsDeleted] = await q<{ n: string }>(
    `SELECT COUNT(*)::text AS n FROM inventory_level il
       JOIN stock_location sl ON sl.id = il.location_id AND sl.deleted_at IS NOT NULL
      WHERE il.deleted_at IS NULL`
  )

  const productsOutside = scId
    ? await q<{ id: string; handle: string }>(
        `SELECT p.id, p.handle FROM product p WHERE p.deleted_at IS NULL AND NOT EXISTS (
           SELECT 1 FROM product_sales_channel psc
            WHERE psc.product_id = p.id AND psc.sales_channel_id = $1 AND psc.deleted_at IS NULL)
          ORDER BY p.handle`,
        [scId]
      )
    : []

  const keysWithout = await q<{ id: string; title: string }>(
    `SELECT k.id, k.title FROM api_key k
      WHERE k.type = 'publishable' AND k.revoked_at IS NULL AND k.deleted_at IS NULL AND NOT EXISTS (
        SELECT 1 FROM publishable_api_key_sales_channel l WHERE l.publishable_key_id = k.id AND l.deleted_at IS NULL)`
  )

  const productsNoImage = await q<{ id: string; handle: string; image_url: string | null }>(
    `SELECT p.id, p.handle, p.metadata->>'image_url' AS image_url FROM product p
      WHERE p.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM image i WHERE i.product_id = p.id AND i.deleted_at IS NULL)
      ORDER BY p.handle`
  )

  const categoriesNoStyle = await q<{ id: string; handle: string }>(
    `SELECT id, handle FROM product_category
      WHERE deleted_at IS NULL AND (metadata IS NULL OR NOT (metadata ? 'accent_color' AND metadata ? 'icon_name'))
      ORDER BY rank`
  )

  const anomalies: string[] = []
  const noSku = await q<{ handle: string; title: string }>(
    `SELECT p.handle, pv.title FROM product_variant pv JOIN product p ON p.id = pv.product_id AND p.deleted_at IS NULL
      WHERE pv.deleted_at IS NULL AND (pv.sku IS NULL OR pv.sku = '')`
  )
  for (const v of noSku) anomalies.push(`Varian tanpa SKU: ${v.handle} / ${v.title}`)
  for (const v of variantsWithoutPrice) {
    if (num(v.metadata?.price) === null) anomalies.push(`Varian tanpa harga Medusa maupun metadata.price: ${v.handle} (${v.sku ?? "tanpa SKU"})`)
  }
  for (const v of variantsWithoutLink) {
    if (!v.item_id) anomalies.push(`Tidak ada inventory item dengan SKU yang sama: ${v.handle} (${v.sku ?? "tanpa SKU"})`)
  }
  for (const p of productsNoImage) if (!p.image_url) anomalies.push(`Produk tanpa gambar sama sekali: ${p.handle}`)

  return {
    stockLocation: {
      active: locations.filter((l) => !l.deleted_at).map((l) => ({ id: l.id, name: l.name })),
      deleted: locations
        .filter((l) => l.deleted_at)
        .map((l) => ({ id: l.id, name: l.name, deletedAt: new Date(l.deleted_at as Date).toISOString() })),
      storeDefaultLocationId: store?.default_location_id ?? null,
    },
    defaultSalesChannelId: scId,
    salesChannelLinkedToLocation: Number(scLoc[0]?.n ?? 0) > 0,
    variantsWithoutPrice: variantsWithoutPrice.map((v) => ({
      variantId: v.id,
      sku: v.sku,
      product: v.handle,
      metadataPrice: num(v.metadata?.price),
    })),
    variantsWithoutInventoryLink: variantsWithoutLink.map((v) => ({ variantId: v.id, sku: v.sku, product: v.handle, inventoryItemId: v.item_id })),
    inventoryItemsWithoutLevel: itemsWithoutLevel.map((i) => ({ inventoryItemId: i.id, sku: i.sku, metadataStock: num(i.stock) })),
    levelsAtDeletedLocation: Number(levelsDeleted?.n ?? 0),
    productsOutsideSalesChannel: productsOutside.map((p) => ({ productId: p.id, handle: p.handle })),
    publishableKeysWithoutChannel: keysWithout,
    productsWithoutImages: productsNoImage.map((p) => ({ productId: p.id, handle: p.handle, imageUrl: p.image_url })),
    categoriesWithoutStyle: categoriesNoStyle.map((c) => ({ categoryId: c.id, handle: c.handle })),
    anomalies,
  }
}
