import type { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { upsertCategories } from "../lib/catalog-import/categories"
import { loadManifest } from "../lib/catalog-import/manifest"
import { upsertPermits } from "../lib/catalog-import/permits"
import { upsertProduct } from "../lib/catalog-import/products"
import { ensureOpeningStock } from "../lib/catalog-import/stock"
import type { ImportLog, ImportOptions } from "../lib/catalog-import/types"
import { getPgPool } from "../lib/db"

/**
 * Imports catalog products from a manifest folder (`manifest.json` + `images/`). Idempotent: products
 * are matched by handle, categories by handle, permits by number. Dry-run by default.
 *
 *   CATALOG_IMPORT_DIR=/tmp/catalog-import npx medusa exec ./src/scripts/import-catalog-products.ts
 *   CATALOG_IMPORT_DIR=... CATALOG_IMPORT_APPLY=1 npx medusa exec ./src/scripts/import-catalog-products.ts
 *   CATALOG_IMPORT_DIR=... CATALOG_IMPORT_APPLY=1 CATALOG_IMPORT_STATUS=published npx medusa exec ...
 *
 * New products are created as draft unless CATALOG_IMPORT_STATUS=published.
 */
function readOptions(env: NodeJS.ProcessEnv = process.env): ImportOptions {
  const dir = env.CATALOG_IMPORT_DIR
  if (!dir) throw new Error("CATALOG_IMPORT_DIR wajib diisi (folder berisi manifest.json dan images/).")
  const status = env.CATALOG_IMPORT_STATUS === "published" ? "published" : "draft"
  return { dir, apply: env.CATALOG_IMPORT_APPLY === "1", status }
}

async function resolveStoreDefaults(container: ExecArgs["container"]) {
  const store = container.resolve(Modules.STORE)
  const stockLocations = container.resolve(Modules.STOCK_LOCATION)
  const fulfillment = container.resolve(Modules.FULFILLMENT)
  const [defaultStore] = await store.listStores({}, { select: ["id", "default_sales_channel_id", "default_location_id"] })
  const salesChannelId = defaultStore?.default_sales_channel_id
  if (!salesChannelId) throw new Error("Store tidak punya default sales channel.")
  const locationId = defaultStore.default_location_id ?? (await stockLocations.listStockLocations({}, { take: 1 }))[0]?.id
  if (!locationId) throw new Error("Tidak ada stock location aktif.")
  const [profile] = await fulfillment.listShippingProfiles({ type: "default" })
  if (!profile) throw new Error("Tidak ada shipping profile default.")
  return { salesChannelId, locationId, shippingProfileId: profile.id }
}

export default async function importCatalogProducts({ container }: ExecArgs) {
  const opts = readOptions()
  const log: ImportLog = (step, message) => console.log(`  [${step}] ${message}`)
  const manifest = loadManifest(opts.dir)
  const env = process.env.APP_ENVIRONMENT ?? "unknown"

  console.log(`\n=== Import Katalog (${env}) — ${opts.apply ? `APPLY, status ${opts.status}` : "DRY-RUN"} ===`)
  console.log(`  ${manifest.categories.length} kategori, ${manifest.permits.length} izin edar, ${manifest.products.length} produk`)

  try {
    const defaults = await resolveStoreDefaults(container)
    log("toko", `sales channel ${defaults.salesChannelId}, lokasi ${defaults.locationId}, shipping profile ${defaults.shippingProfileId}`)

    const categories = await upsertCategories(container, manifest.categories, opts.apply, log)
    await upsertPermits(manifest.permits, opts.apply, log)
    for (const product of manifest.products) {
      await upsertProduct(container, product, { ...defaults, categories }, opts, log)
    }
    await ensureOpeningStock(container, manifest.products, defaults.locationId, opts.apply, log)
  } finally {
    await getPgPool().end()
  }

  console.log(opts.apply ? "\nSelesai.\n" : "\nMode DRY-RUN: tidak ada data yang diubah. Set CATALOG_IMPORT_APPLY=1 untuk menulis.\n")
}
