import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import type { ImportLog, ImportProduct } from "./types"

/**
 * Creates the opening stock level for each SKU at the given location. An existing level is never
 * overwritten: once the product is live, stock belongs to orders and Stock Opname.
 */
export async function ensureOpeningStock(
  container: MedusaContainer,
  products: ImportProduct[],
  locationId: string,
  apply: boolean,
  log: ImportLog
): Promise<void> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const inventory = container.resolve(Modules.INVENTORY)
  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: ["id", "sku", "inventory_items.inventory_item_id"],
    filters: { sku: products.map((p) => p.sku) },
  })
  const itemBySku = new Map<string, string>()
  for (const v of variants as Array<{ sku?: string | null; inventory_items?: Array<{ inventory_item_id?: string }> }>) {
    const itemId = v.inventory_items?.[0]?.inventory_item_id
    if (v.sku && itemId) itemBySku.set(v.sku, itemId)
  }

  for (const p of products) {
    const itemId = itemBySku.get(p.sku)
    if (!itemId) {
      log("stok", `${p.sku}: inventory item belum ada${apply ? " (periksa varian!)" : " (dibuat saat apply)"}`)
      continue
    }
    const levels = await inventory.listInventoryLevels({ inventory_item_id: itemId, location_id: locationId })
    if (levels.length) {
      log("stok", `${p.sku}: level sudah ada (${levels[0].stocked_quantity}), tidak diubah`)
      continue
    }
    log("stok", `${p.sku}: set ${p.stock}`)
    if (!apply) continue
    await inventory.createInventoryLevels([
      { inventory_item_id: itemId, location_id: locationId, stocked_quantity: p.stock },
    ])
  }
}
