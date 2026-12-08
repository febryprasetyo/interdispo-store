import type { PoolClient } from "pg"
import { getPgPool } from "../db"
import type { ResolvedCheckoutItem, ResolvedCheckoutVariant } from "./order-persistence"
import { CheckoutError, type CheckoutItemInput } from "./types"

interface InsufficientItem {
  variantId: string
  sku: string
  title: string
  requested: number
  available: number
}

const VARIANT_SQL = (byId: boolean) => `SELECT
   pv.id AS variant_id,
   pv.product_id,
   p.title AS product_title,
   pv.title AS variant_title,
   pv.sku,
   COALESCE(pv.thumbnail, p.thumbnail) AS thumbnail,
   pv.weight,
   pv.manage_inventory,
   pv.allow_backorder,
   (
     SELECT pr.amount
     FROM product_variant_price_set pvps
     JOIN price pr ON pr.price_set_id = pvps.price_set_id AND pr.deleted_at IS NULL
     WHERE pvps.variant_id = pv.id AND pvps.deleted_at IS NULL
     ORDER BY CASE WHEN LOWER(pr.currency_code) = 'idr' THEN 0 ELSE 1 END, pr.created_at DESC
     LIMIT 1
   ) AS unit_price,
   pvii.inventory_item_id,
   il.location_id,
   il.stocked_quantity,
   il.reserved_quantity
 FROM product_variant pv
 JOIN product p ON p.id = pv.product_id AND p.deleted_at IS NULL
 LEFT JOIN product_variant_inventory_item pvii
   ON pvii.variant_id = pv.id AND pvii.deleted_at IS NULL
 LEFT JOIN inventory_level il
   ON il.inventory_item_id = pvii.inventory_item_id AND il.deleted_at IS NULL
 WHERE pv.deleted_at IS NULL
   AND ${byId ? "pv.id = $1" : "pv.sku = $1"}
 LIMIT 1`

/**
 * Every variant with managed inventory is stock-checked, also when Medusa's `allow_backorder` is on:
 * checkout always reserves managed stock and the DB forbids reserved > stocked
 * (`chk_inventory_no_oversell`), so a backorder line would fail as a 500 instead of a clear 409.
 */
const tracksStock = (v: ResolvedCheckoutVariant) => v.manage_inventory

function throwInsufficient(insufficient: InsufficientItem[]): void {
  if (insufficient.length === 0) return
  const first = insufficient[0]
  throw new CheckoutError(
    409,
    "INSUFFICIENT_STOCK",
    `Stok tidak mencukupi untuk ${first.title} (tersedia ${first.available}, diminta ${first.requested}).`,
    { items: insufficient }
  )
}

function shortfall(r: ResolvedCheckoutItem, stocked: number, reserved: number): InsufficientItem | null {
  const available = Math.max(0, Math.floor(stocked - reserved))
  if (available >= r.item.quantity) return null
  return {
    variantId: r.variant.variant_id,
    sku: r.variant.sku ?? "",
    title: r.variant.product_title,
    requested: r.item.quantity,
    available,
  }
}

/**
 * Resolves cart lines to variants with server-side prices, outside any transaction (plain pool reads).
 * Also fails fast on stock that is already insufficient; the authoritative check is
 * {@link lockAndVerifyStock} inside the checkout transaction.
 */
export async function resolveCheckoutItems(items: CheckoutItemInput[]): Promise<ResolvedCheckoutItem[]> {
  const merged = new Map<string, CheckoutItemInput>()
  for (const item of items) {
    const key = item.variantId ? `id:${item.variantId}` : `sku:${item.sku}`
    const prev = merged.get(key)
    if (prev) prev.quantity += item.quantity
    else merged.set(key, { ...item })
  }

  const pool = getPgPool()
  const resolved: ResolvedCheckoutItem[] = []
  const insufficient: InsufficientItem[] = []

  for (const item of merged.values()) {
    const byId = Boolean(item.variantId)
    const res = await pool.query<ResolvedCheckoutVariant>(VARIANT_SQL(byId), [byId ? item.variantId : item.sku])
    const variant = res.rows[0]
    if (!variant) {
      throw new CheckoutError(400, "VARIANT_NOT_FOUND", `Produk ${item.sku ?? item.variantId ?? ""} tidak ditemukan.`)
    }

    const unitPrice = Math.round(Number(variant.unit_price ?? 0))
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new CheckoutError(400, "INVALID_PRODUCT_PRICE", `Harga produk ${variant.product_title} belum tersedia.`)
    }

    const line: ResolvedCheckoutItem = { item, variant, unitPrice }
    if (tracksStock(variant)) {
      const missing = !variant.inventory_item_id || !variant.location_id
      const short = missing
        ? shortfall(line, 0, 0)
        : shortfall(line, Number(variant.stocked_quantity ?? 0), Number(variant.reserved_quantity ?? 0))
      if (short) insufficient.push(short)
    }
    resolved.push(line)
  }

  throwInsufficient(insufficient)
  return resolved
}

/**
 * Locks the inventory rows of every stock-tracked line (`FOR UPDATE`) and re-checks availability.
 * Rows are locked in a fixed order (inventory item, then location) so concurrent carts that hold
 * the same products in a different order cannot deadlock each other.
 */
export async function lockAndVerifyStock(client: PoolClient, resolved: ResolvedCheckoutItem[]): Promise<void> {
  const tracked = resolved
    .filter((r) => tracksStock(r.variant))
    .sort((a, b) =>
      `${a.variant.inventory_item_id ?? ""}|${a.variant.location_id ?? ""}`.localeCompare(
        `${b.variant.inventory_item_id ?? ""}|${b.variant.location_id ?? ""}`
      )
    )

  const insufficient: InsufficientItem[] = []
  for (const r of tracked) {
    if (!r.variant.inventory_item_id || !r.variant.location_id) {
      insufficient.push(shortfall(r, 0, 0) as InsufficientItem)
      continue
    }
    const levelRes = await client.query<{ stocked_quantity: string; reserved_quantity: string }>(
      `SELECT stocked_quantity::text, reserved_quantity::text
       FROM inventory_level
       WHERE inventory_item_id = $1 AND location_id = $2 AND deleted_at IS NULL
       FOR UPDATE`,
      [r.variant.inventory_item_id, r.variant.location_id]
    )
    const short = shortfall(
      r,
      Number(levelRes.rows[0]?.stocked_quantity ?? 0),
      Number(levelRes.rows[0]?.reserved_quantity ?? 0)
    )
    if (short) insufficient.push(short)
  }
  throwInsufficient(insufficient)
}
