/**
 * Variant stock (Medusa inventory levels at the main warehouse) for the product form.
 * Writes go through /admin/inventory-items*, which is guarded by RBAC `action.adjust_inventory`.
 */
export interface VariantStockLevel {
  variantId: string
  title: string
  sku: string | null
  inventoryItemId: string | null
  stocked: number | null
  reserved: number
}

interface RawVariant {
  id: string
  title?: string
  sku?: string | null
  inventory_items?: Array<{
    inventory_item_id: string
    inventory?: { location_levels?: Array<{ location_id: string; stocked_quantity: number; reserved_quantity: number }> }
  }>
}

const FIELDS =
  "id,variants.id,variants.title,variants.sku,variants.inventory_items.inventory_item_id," +
  "variants.inventory_items.inventory.location_levels.location_id," +
  "variants.inventory_items.inventory.location_levels.stocked_quantity," +
  "variants.inventory_items.inventory.location_levels.reserved_quantity"

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  })
  const json = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok) {
    const reason = res.status === 403 ? "Tidak punya izin mengubah stok (Adjust Stok Fisik)." : json.message
    throw new Error(reason || `Gagal memproses stok (HTTP ${res.status})`)
  }
  return json
}

export async function fetchMainLocationId(): Promise<string | null> {
  const json = await call<{ stock_locations?: Array<{ id: string }> }>("/admin/stock-locations?limit=1&fields=id")
  return json.stock_locations?.[0]?.id ?? null
}

export async function fetchVariantStock(productId: string, locationId: string | null): Promise<VariantStockLevel[]> {
  const json = await call<{ product?: { variants?: RawVariant[] } }>(
    `/admin/products/${encodeURIComponent(productId)}?fields=${FIELDS}`
  )
  return (json.product?.variants ?? []).map((v) => {
    const link = v.inventory_items?.[0]
    const level = link?.inventory?.location_levels?.find((l) => !locationId || l.location_id === locationId)
    return {
      variantId: v.id,
      title: v.title ?? "",
      sku: v.sku ?? null,
      inventoryItemId: link?.inventory_item_id ?? null,
      stocked: level ? level.stocked_quantity : null,
      reserved: level?.reserved_quantity ?? 0,
    }
  })
}

/** Sets the stocked quantity of one variant at the main warehouse, creating item/link/level if missing. */
export async function setVariantStock(productId: string, level: VariantStockLevel, locationId: string, quantity: number) {
  let itemId = level.inventoryItemId
  if (!itemId) {
    const created = await call<{ inventory_item: { id: string } }>("/admin/inventory-items", {
      method: "POST",
      body: JSON.stringify({ sku: level.sku || undefined, title: level.title || undefined }),
    })
    itemId = created.inventory_item.id
    await call(`/admin/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(level.variantId)}/inventory-items`, {
      method: "POST",
      body: JSON.stringify({ inventory_item_id: itemId, required_quantity: 1 }),
    })
  }
  if (level.stocked === null || !level.inventoryItemId) {
    await call(`/admin/inventory-items/${encodeURIComponent(itemId)}/location-levels`, {
      method: "POST",
      body: JSON.stringify({ location_id: locationId, stocked_quantity: quantity }),
    })
  } else {
    await call(`/admin/inventory-items/${encodeURIComponent(itemId)}/location-levels/${encodeURIComponent(locationId)}`, {
      method: "POST",
      body: JSON.stringify({ stocked_quantity: quantity }),
    })
  }
}
