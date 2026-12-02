import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { type CatalogNormalizationReport, DEFAULT_CATEGORY_STYLE } from "./report"

/** Official warehouse (matches CMS "Lokasi Toko & CS"). */
export const WAREHOUSE = {
  name: "Gudang Pusat Interdispo Jakarta",
  address: {
    address_1: "Jl. Rw. Terate II No.6 Kw. Industri Pulogadung, RW.9, Jatinegara, Kec. Cakung",
    city: "Kota Jakarta Timur",
    province: "DKI Jakarta",
    postal_code: "13920",
    country_code: "id",
  },
}

export type ApplyLog = (step: string, message: string) => void

/**
 * Applies the fixes listed in the report using Medusa modules & links.
 * Only fills missing data: never overwrites existing prices, links, levels or images.
 */
export async function applyNormalization(container: MedusaContainer, report: CatalogNormalizationReport, log: ApplyLog) {
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const stockLocations = container.resolve(Modules.STOCK_LOCATION)
  const inventory = container.resolve(Modules.INVENTORY)
  const pricing = container.resolve(Modules.PRICING)
  const products = container.resolve(Modules.PRODUCT)
  const scId = report.defaultSalesChannelId
  if (!scId) throw new Error("Store tidak punya default sales channel; hentikan normalisasi.")

  // 1. Stock location: restore the store default location (soft-deleted) and align it with the real warehouse.
  let locationId = report.stockLocation.active[0]?.id ?? null
  if (!locationId) {
    const target = report.stockLocation.deleted.find((l) => l.id === report.stockLocation.storeDefaultLocationId) ?? report.stockLocation.deleted[0]
    if (target) {
      await stockLocations.restoreStockLocations([target.id])
      locationId = target.id
      log("lokasi", `Dipulihkan: ${target.id}`)
    } else {
      const created = await stockLocations.createStockLocations({ name: WAREHOUSE.name, address: WAREHOUSE.address })
      locationId = created.id
      log("lokasi", `Dibuat: ${created.id}`)
    }
    await stockLocations.updateStockLocations(locationId, { name: WAREHOUSE.name, address: WAREHOUSE.address })
    log("lokasi", `Nama & alamat diselaraskan: ${WAREHOUSE.name}`)
  }
  if (!report.salesChannelLinkedToLocation) {
    await link.create({ [Modules.SALES_CHANNEL]: { sales_channel_id: scId }, [Modules.STOCK_LOCATION]: { stock_location_id: locationId } })
    log("lokasi", "Ditautkan ke Default Sales Channel")
  }

  // 2. Inventory: link variants to inventory items by SKU, then create missing levels.
  for (const v of report.variantsWithoutInventoryLink) {
    if (!v.inventoryItemId) continue
    await link.create({ [Modules.PRODUCT]: { variant_id: v.variantId }, [Modules.INVENTORY]: { inventory_item_id: v.inventoryItemId } })
    log("inventory", `Tautan varian ${v.sku} -> ${v.inventoryItemId}`)
  }
  const levels = report.inventoryItemsWithoutLevel.map((i) => ({
    inventory_item_id: i.inventoryItemId,
    location_id: locationId as string,
    stocked_quantity: Math.max(0, Math.floor(i.metadataStock ?? 0)),
  }))
  if (levels.length) {
    await inventory.createInventoryLevels(levels)
    log("inventory", `Level stok dibuat: ${levels.length}`)
  }

  // 3. Prices: native IDR price set from metadata.price.
  for (const v of report.variantsWithoutPrice) {
    if (v.metadataPrice === null) continue
    const priceSet = await pricing.createPriceSets({ prices: [{ amount: v.metadataPrice, currency_code: "idr" }] })
    await link.create({ [Modules.PRODUCT]: { variant_id: v.variantId }, [Modules.PRICING]: { price_set_id: priceSet.id } })
    log("harga", `${v.sku}: Rp ${v.metadataPrice}`)
  }

  // 4. Sales channel links for products and publishable keys.
  if (report.productsOutsideSalesChannel.length) {
    await link.create(
      report.productsOutsideSalesChannel.map((p) => ({ [Modules.PRODUCT]: { product_id: p.productId }, [Modules.SALES_CHANNEL]: { sales_channel_id: scId } }))
    )
    log("sales-channel", `Produk ditautkan: ${report.productsOutsideSalesChannel.length}`)
  }
  for (const k of report.publishableKeysWithoutChannel) {
    await link.create({ [Modules.API_KEY]: { publishable_key_id: k.id }, [Modules.SALES_CHANNEL]: { sales_channel_id: scId } })
    log("sales-channel", `Publishable key ditautkan: ${k.title}`)
  }

  // 5. Images from metadata.image_url.
  for (const p of report.productsWithoutImages) {
    if (!p.imageUrl) continue
    await products.updateProducts(p.productId, { images: [{ url: p.imageUrl }], thumbnail: p.imageUrl })
    log("gambar", `${p.handle}`)
  }

  // 6. Category storefront style metadata.
  for (const c of report.categoriesWithoutStyle) {
    const style = DEFAULT_CATEGORY_STYLE[c.handle] ?? { accent_color: "#014EA2", icon_name: "Package" }
    const [current] = await products.listProductCategories({ id: c.categoryId }, { select: ["id", "metadata"] })
    await products.updateProductCategories(c.categoryId, { metadata: { ...(current?.metadata ?? {}), ...style } })
    log("kategori", `${c.handle}: ${style.icon_name} ${style.accent_color}`)
  }
}
