import type { SavedCartLine, SavedCartPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { AccountError } from "./types"

const MAX_LINES = 100
const MAX_QUANTITY = 9999
const MAX_TEXT = 200

function readText(value: unknown, field: string, required: boolean): string {
  if (value === undefined || value === null || value === "") {
    if (required) throw new AccountError(400, "INVALID_CART", `Baris keranjang tidak valid: ${field} wajib diisi.`)
    return ""
  }
  if (typeof value !== "string" || value.length > MAX_TEXT) {
    throw new AccountError(400, "INVALID_CART", `Baris keranjang tidak valid: ${field}.`)
  }
  return value.trim()
}

/** Validates and normalizes client-sent cart lines; merges duplicate lines by summing quantity. */
export function normalizeSavedCartLines(input: unknown): SavedCartLine[] {
  if (!Array.isArray(input)) {
    throw new AccountError(400, "INVALID_CART", "Format keranjang tidak valid.")
  }
  if (input.length > MAX_LINES) {
    throw new AccountError(400, "CART_TOO_LARGE", `Keranjang maksimal ${MAX_LINES} produk.`)
  }

  const byKey = new Map<string, SavedCartLine>()
  for (const raw of input) {
    if (!raw || typeof raw !== "object") {
      throw new AccountError(400, "INVALID_CART", "Baris keranjang tidak valid.")
    }
    const row = raw as Record<string, unknown>
    const productSlug = readText(row.productSlug, "productSlug", true)
    const productId = readText(row.productId, "productId", true)
    const sku = readText(row.sku, "sku", false)
    const variantId = readText(row.variantId, "variantId", false)
    const variantLabel = readText(row.variantLabel, "variantLabel", false)
    const quantity = Number(row.quantity)
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new AccountError(400, "INVALID_CART", "Jumlah produk di keranjang tidak valid.")
    }

    // Same identity rule as the storefront's cartLineKey().
    const key = sku || (variantId ? `variant:${variantId}` : `product:${productId}`)
    const existing = byKey.get(key)
    if (existing) {
      existing.quantity = Math.min(existing.quantity + quantity, MAX_QUANTITY)
      continue
    }
    byKey.set(key, {
      productSlug,
      productId,
      sku,
      ...(variantId ? { variantId } : {}),
      ...(variantLabel ? { variantLabel } : {}),
      quantity: Math.min(quantity, MAX_QUANTITY),
    })
  }
  return Array.from(byKey.values())
}

/** Reads the customer's saved account cart (empty when none was saved yet). */
export async function getSavedCart(customerId: string): Promise<SavedCartPayload> {
  const res = await getPgPool().query<{ items: unknown; updated_at: Date | string }>(
    `SELECT items, updated_at FROM interdispo_customer_carts WHERE customer_id = $1`,
    [customerId]
  )
  const row = res.rows[0]
  if (!row) return { items: [], updatedAt: null }
  let items: SavedCartLine[] = []
  try {
    items = normalizeSavedCartLines(row.items)
  } catch {
    items = []
  }
  return { items, updatedAt: new Date(row.updated_at).toISOString() }
}

/** Replaces the customer's saved account cart with the given lines. */
export async function replaceSavedCart(customerId: string, input: unknown): Promise<SavedCartPayload> {
  const items = normalizeSavedCartLines(input)
  const res = await getPgPool().query<{ updated_at: Date | string }>(
    `INSERT INTO interdispo_customer_carts (customer_id, items, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (customer_id) DO UPDATE SET items = EXCLUDED.items, updated_at = NOW()
     RETURNING updated_at`,
    [customerId, JSON.stringify(items)]
  )
  return { items, updatedAt: new Date(res.rows[0].updated_at).toISOString() }
}
