import crypto from "crypto"
import type { Pool, PoolClient } from "pg"

type PgQueryable = Pool | PoolClient

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString("hex")}`
}

function rawNum(val: number): string {
  return JSON.stringify({ value: String(Math.round(val)), precision: 20 })
}

/**
 * Syncs native Medusa payment_collection & order_payment_collection so
 * built-in /app/orders displays Paid / Captured / Not paid accurately.
 */
export async function syncMedusaOrderPayment(
  db: PgQueryable,
  orderId: string,
  status: string,
  grossAmount: number
): Promise<void> {
  const isPaid = status === "settlement" || status === "capture"
  const isCanceled = status === "cancel" || status === "expire" || status === "deny"
  const paycolStatus = isPaid ? "completed" : isCanceled ? "canceled" : "not_paid"
  const captured = isPaid ? Math.max(0, Math.round(grossAmount)) : 0
  const total = Math.max(0, Math.round(grossAmount))

  const existing = await db.query<{ payment_collection_id: string }>(
    `SELECT payment_collection_id FROM order_payment_collection
     WHERE order_id = $1 AND deleted_at IS NULL
     LIMIT 1`,
    [orderId]
  )

  if (existing.rows[0]?.payment_collection_id) {
    await db.query(
      `UPDATE payment_collection
       SET status = $2,
           amount = $3,
           raw_amount = $4::jsonb,
           authorized_amount = $3,
           raw_authorized_amount = $4::jsonb,
           captured_amount = $5,
           raw_captured_amount = $6::jsonb,
           completed_at = CASE WHEN $7 THEN COALESCE(completed_at, NOW()) ELSE completed_at END,
           updated_at = NOW()
       WHERE id = $1 AND deleted_at IS NULL`,
      [existing.rows[0].payment_collection_id, paycolStatus, total, rawNum(total), captured, rawNum(captured), isPaid]
    )
    return
  }

  const paycolId = makeId("paycol")
  const linkId = makeId("opc")
  await db.query(
    `INSERT INTO payment_collection
       (id, currency_code, amount, raw_amount, authorized_amount, raw_authorized_amount,
        captured_amount, raw_captured_amount, refunded_amount, raw_refunded_amount,
        status, completed_at, created_at, updated_at)
     VALUES ($1, 'idr', $2, $3::jsonb, $2, $3::jsonb, $4, $5::jsonb, 0, $6::jsonb,
             $7, CASE WHEN $8 THEN NOW() ELSE NULL END, NOW(), NOW())`,
    [paycolId, total, rawNum(total), captured, rawNum(captured), rawNum(0), paycolStatus, isPaid]
  )
  await db.query(
    `INSERT INTO order_payment_collection (id, order_id, payment_collection_id, created_at, updated_at)
     VALUES ($1, $2, $3, NOW(), NOW())`,
    [linkId, orderId, paycolId]
  )
}

/**
 * Syncs native Medusa fulfillment, fulfillment_item & order_fulfillment so
 * built-in /app/orders displays Fulfilled / Shipped / Delivered accurately.
 */
export async function syncMedusaOrderFulfillment(
  db: PgQueryable,
  orderId: string,
  shipmentStatus: string
): Promise<void> {
  const isShipped =
    shipmentStatus === "picked" ||
    shipmentStatus === "dropping_off" ||
    shipmentStatus === "delivered"
  const isDelivered = shipmentStatus === "delivered"
  const isCanceled = shipmentStatus === "cancelled" || shipmentStatus === "returned"

  const existing = await db.query<{ fulfillment_id: string }>(
    `SELECT fulfillment_id FROM order_fulfillment
     WHERE order_id = $1 AND deleted_at IS NULL
     LIMIT 1`,
    [orderId]
  )

  if (existing.rows[0]?.fulfillment_id) {
    await db.query(
      `UPDATE fulfillment
       SET packed_at = COALESCE(packed_at, NOW()),
           shipped_at = CASE WHEN $2 THEN COALESCE(shipped_at, NOW()) ELSE shipped_at END,
           delivered_at = CASE WHEN $3 THEN COALESCE(delivered_at, NOW()) ELSE delivered_at END,
           canceled_at = CASE WHEN $4 THEN COALESCE(canceled_at, NOW()) ELSE canceled_at END,
           updated_at = NOW()
       WHERE id = $1 AND deleted_at IS NULL`,
      [existing.rows[0].fulfillment_id, isShipped, isDelivered, isCanceled]
    )
    return
  }

  const locRes = await db.query<{ id: string }>(
    `SELECT id FROM stock_location WHERE deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`
  )
  const locationId = locRes.rows[0]?.id ?? "sloc_default"
  const fulId = makeId("ful")
  const linkId = makeId("of")

  await db.query(
    `INSERT INTO fulfillment
       (id, location_id, packed_at, shipped_at, delivered_at, canceled_at,
        provider_id, requires_shipping, created_at, updated_at)
     VALUES ($1, $2, NOW(),
             CASE WHEN $3 THEN NOW() ELSE NULL END,
             CASE WHEN $4 THEN NOW() ELSE NULL END,
             CASE WHEN $5 THEN NOW() ELSE NULL END,
             'manual_manual', TRUE, NOW(), NOW())`,
    [fulId, locationId, isShipped, isDelivered, isCanceled]
  )
  await db.query(
    `INSERT INTO order_fulfillment (id, order_id, fulfillment_id, created_at, updated_at)
     VALUES ($1, $2, $3, NOW(), NOW())`,
    [linkId, orderId, fulId]
  )

  const itemsRes = await db.query<{
    line_item_id: string
    title: string
    sku: string | null
    quantity: string | number
  }>(
    `SELECT oli.id AS line_item_id, oli.title, COALESCE(oli.variant_sku, '') AS sku, oi.quantity
     FROM order_item oi
     JOIN order_line_item oli ON oli.id = oi.item_id AND oli.deleted_at IS NULL
     WHERE oi.order_id = $1 AND oi.deleted_at IS NULL`,
    [orderId]
  )

  for (const it of itemsRes.rows) {
    const qty = Math.max(1, Math.round(Number(it.quantity) || 1))
    await db.query(
      `INSERT INTO fulfillment_item
         (id, title, sku, barcode, quantity, raw_quantity, line_item_id, fulfillment_id, created_at, updated_at)
       VALUES ($1, $2, $3, $3, $4, $5::jsonb, $6, $7, NOW(), NOW())`,
      [makeId("fulit"), it.title, it.sku || "-", qty, rawNum(qty), it.line_item_id, fulId]
    )
  }
}
