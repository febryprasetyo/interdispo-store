/**
 * Shared setup for tests/concurrency: runs the real checkout / webhook / expiry code against a
 * disposable PostgreSQL (Medusa schema + src/migrations). Refuses to run on any other database.
 */
import crypto from "crypto"
import { Pool } from "pg"
import { getPgPool } from "../../src/lib/db"
import { getShippingProvider } from "../../src/lib/providers/biteship"

// Deliberately NOT DATABASE_URL: modules under test load apps/backend/.env, which points at a real DB.
const url = process.env.CONCURRENCY_DATABASE_URL || "postgres://interdispo:ci@127.0.0.1:55432/interdispo_ci"

const dbName = new URL(url).pathname.replace(/^\//, "")
if (!/_(ci|test)$/.test(dbName)) {
  throw new Error(
    `Concurrency tests write orders and stock; refusing database "${dbName}". Use a disposable DB named *_ci or *_test.`
  )
}

// The code under test reads these lazily through getPgPool() / provider factories.
process.env.DATABASE_URL = url
process.env.DIRECT_DATABASE_URL = url
process.env.MIDTRANS_PROVIDER_MODE = "mock"
process.env.BITESHIP_PROVIDER_MODE = "mock"

export const db = new Pool({ connectionString: url, max: 5 })

export const uid = (prefix: string) => `${prefix}_cc_${crypto.randomBytes(6).toString("hex")}`

const raw = (n: number) => JSON.stringify({ value: String(n), precision: 20 })

let baseReady: Promise<{ locationId: string }> | null = null

/** Region, sales channel and stock location shared by every seeded product. */
export function ensureBase(): Promise<{ locationId: string }> {
  if (!baseReady) {
    baseReady = (async () => {
      await db.query(
        `INSERT INTO region (id, name, currency_code) VALUES ('reg_cc_idr', 'Indonesia', 'idr')
         ON CONFLICT (id) DO NOTHING`
      )
      await db.query(
        `INSERT INTO sales_channel (id, name) VALUES ('sc_cc_default', 'Default')
         ON CONFLICT (id) DO NOTHING`
      )
      await db.query(
        `INSERT INTO stock_location (id, name) VALUES ('sloc_cc_main', 'Gudang Uji')
         ON CONFLICT (id) DO NOTHING`
      )
      return { locationId: "sloc_cc_main" }
    })()
  }
  return baseReady
}

export interface SeededProduct {
  variantId: string
  sku: string
  inventoryItemId: string
  locationId: string
  price: number
}

/** Creates a product with one inventory-managed variant and `stock` units at the test location. */
export async function seedProduct(opts: { stock: number; price?: number }): Promise<SeededProduct> {
  const { locationId } = await ensureBase()
  const price = opts.price ?? 25000
  const productId = uid("prod")
  const variantId = uid("variant")
  const sku = uid("SKU").toUpperCase()
  const priceSetId = uid("pset")
  const inventoryItemId = uid("iitem")

  await db.query(`INSERT INTO product (id, title, handle, status) VALUES ($1, 'Produk Medis Uji', $1, 'published')`, [productId])
  await db.query(
    `INSERT INTO product_variant (id, title, product_id, sku, manage_inventory, allow_backorder, weight)
     VALUES ($1, 'Default', $2, $3, TRUE, FALSE, 200)`,
    [variantId, productId, sku]
  )
  await db.query(`INSERT INTO price_set (id) VALUES ($1)`, [priceSetId])
  await db.query(
    `INSERT INTO price (id, price_set_id, currency_code, amount, raw_amount) VALUES ($1, $2, 'idr', $3, $4::jsonb)`,
    [uid("price"), priceSetId, price, raw(price)]
  )
  await db.query(
    `INSERT INTO product_variant_price_set (id, variant_id, price_set_id) VALUES ($1, $2, $3)`,
    [uid("pvps"), variantId, priceSetId]
  )
  await db.query(`INSERT INTO inventory_item (id, sku) VALUES ($1, $2)`, [inventoryItemId, sku])
  await db.query(
    `INSERT INTO product_variant_inventory_item (id, variant_id, inventory_item_id, required_quantity)
     VALUES ($1, $2, $3, 1)`,
    [uid("pvii"), variantId, inventoryItemId]
  )
  await db.query(
    `INSERT INTO inventory_level (id, inventory_item_id, location_id, stocked_quantity, raw_stocked_quantity,
       reserved_quantity, raw_reserved_quantity, incoming_quantity, raw_incoming_quantity)
     VALUES ($1, $2, $3, $4, $5::jsonb, 0, $6::jsonb, 0, $6::jsonb)`,
    [uid("ilev"), inventoryItemId, locationId, opts.stock, raw(opts.stock), raw(0)]
  )
  return { variantId, sku, inventoryItemId, locationId, price }
}

export async function stockLevel(p: SeededProduct): Promise<{ stocked: number; reserved: number }> {
  const res = await db.query<{ stocked: string; reserved: string }>(
    `SELECT stocked_quantity::text AS stocked, reserved_quantity::text AS reserved
     FROM inventory_level WHERE inventory_item_id = $1 AND location_id = $2`,
    [p.inventoryItemId, p.locationId]
  )
  return { stocked: Number(res.rows[0].stocked), reserved: Number(res.rows[0].reserved) }
}

/** A complete checkout payload; shipping uses the mock Biteship provider's first rate. */
export async function checkoutInput(
  items: Array<{ variantId: string; quantity: number }>,
  idempotencyKey = uid("idem")
) {
  const rates = await getShippingProvider().getRates({
    areaId: "area_jkt_cakung",
    destinationPostalCode: "13920",
    weightGrams: 1000,
    subtotal: 100000,
  })
  const rate = rates.rates[0]
  const phoneSuffix = crypto.createHash("sha256").update(idempotencyKey).digest("hex").slice(0, 8)
  return {
    items,
    customer: { name: "Pembeli Uji", phone: `0878${phoneSuffix}`, email: `${idempotencyKey}@example.test` },
    shipping: {
      areaId: "area_jkt_cakung",
      streetAddress: "Jl. Rawagelam No. 1, Cakung",
      postalCode: "13920",
      courierCode: rate.courier_code,
      courierServiceCode: rate.courier_service_code,
      insuranceEnabled: false,
    },
    acceptedTerms: true,
    idempotencyKey,
  }
}

export async function closeAll(): Promise<void> {
  await Promise.allSettled([db.end(), getPgPool().end()])
}

/** Splits settled results into fulfilled values and rejection reasons. */
export function partition<T>(results: PromiseSettledResult<T>[]) {
  const ok: T[] = []
  const errors: unknown[] = []
  for (const r of results) {
    if (r.status === "fulfilled") ok.push(r.value)
    else errors.push(r.reason)
  }
  return { ok, errors }
}
