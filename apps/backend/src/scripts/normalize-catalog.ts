import type { ExecArgs } from "@medusajs/framework/types"
import { getPgPool } from "../lib/db"
import { applyNormalization } from "../lib/catalog-normalize/apply"
import { buildNormalizationReport, type CatalogNormalizationReport } from "../lib/catalog-normalize/report"

/**
 * Normalizes seeded catalog data into native Medusa models (prices, inventory, sales channels, images,
 * category style). Read-only by default; set CATALOG_NORMALIZE_APPLY=1 to write.
 *
 *   npx medusa exec ./src/scripts/normalize-catalog.ts                          # dry-run report
 *   CATALOG_NORMALIZE_APPLY=1 npx medusa exec ./src/scripts/normalize-catalog.ts  # apply (back up DB first)
 */
function printReport(r: CatalogNormalizationReport) {
  const line = (label: string, count: number, detail = "") => console.log(`  ${count > 0 ? "[PERLU]" : "[OK]   "} ${label}: ${count}${detail}`)
  console.log("\n=== Laporan Normalisasi Katalog ===")
  console.log(`  Stock location aktif: ${r.stockLocation.active.map((l) => l.name).join(", ") || "-"}`)
  console.log(`  Stock location terhapus: ${r.stockLocation.deleted.map((l) => `${l.name} (${l.id}, ${l.deletedAt})`).join(", ") || "-"}`)
  console.log(`  Lokasi default toko: ${r.stockLocation.storeDefaultLocationId ?? "-"} | Default sales channel: ${r.defaultSalesChannelId ?? "-"}`)
  line("Tidak ada stock location aktif", r.stockLocation.active.length ? 0 : 1)
  line("Sales channel belum tertaut ke stock location", r.salesChannelLinkedToLocation ? 0 : 1)
  line("Level stok di lokasi terhapus", r.levelsAtDeletedLocation)
  line("Varian tanpa harga Medusa (IDR)", r.variantsWithoutPrice.length)
  line("Varian belum tertaut inventory item", r.variantsWithoutInventoryLink.length)
  line("Inventory item tanpa level stok", r.inventoryItemsWithoutLevel.length)
  line("Produk di luar Default Sales Channel", r.productsOutsideSalesChannel.length)
  line("Publishable key tanpa sales channel", r.publishableKeysWithoutChannel.length)
  line("Produk tanpa baris gambar", r.productsWithoutImages.length)
  line("Kategori tanpa ikon/warna", r.categoriesWithoutStyle.length)
  console.log(`\n  Contoh harga dari metadata: ${r.variantsWithoutPrice.slice(0, 5).map((v) => `${v.sku}=Rp${v.metadataPrice}`).join(", ")}`)
  console.log(`  Contoh stok dari metadata: ${r.inventoryItemsWithoutLevel.slice(0, 5).map((i) => `${i.sku}=${i.metadataStock}`).join(", ") || "- (level sudah ada)"}`)
  console.log(`\n  Anomali (${r.anomalies.length}):`)
  for (const a of r.anomalies) console.log(`   - ${a}`)
}

export default async function normalizeCatalog({ container }: ExecArgs) {
  const apply = process.env.CATALOG_NORMALIZE_APPLY === "1"
  const pool = getPgPool()
  try {
    const report = await buildNormalizationReport(pool)
    printReport(report)

    if (!apply) {
      console.log("\nMode DRY-RUN: tidak ada data yang diubah. Jalankan dengan CATALOG_NORMALIZE_APPLY=1 setelah backup DB.\n")
      console.log(`JSON_REPORT ${JSON.stringify(report)}`)
      return
    }

    console.log("\nMode APPLY: menerapkan perbaikan...")
    await applyNormalization(container, report, (step, message) => console.log(`  [${step}] ${message}`))
    printReport(await buildNormalizationReport(pool))
  } finally {
    await pool.end()
  }
}
