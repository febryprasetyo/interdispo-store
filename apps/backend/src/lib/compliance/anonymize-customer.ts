import crypto from "crypto"
import type { Pool, PoolClient } from "pg"
import { getPgPool } from "../db"
import { AdminCustomerError } from "../customers/types"
import { forfeitPointsForErasureInTx } from "../loyalty/expiry-service"
import { deleteStoredReturnMedia } from "../returns/video-storage"

/**
 * Customer erasure for UU PDP data-subject requests, done as anonymisation:
 * orders, invoices and payment rows stay (tax law requires keeping them), but
 * every field that identifies the person is blanked or replaced.
 */

export const ERASED_FIRST_NAME = "Pelanggan"
export const ERASED_LAST_NAME = "Dihapus"
export const ERASED_PLACEHOLDER = "[dihapus]"

/** Order metadata keys that hold personal data. Region data (city, province, postal_code) stays for reporting. */
export const ORDER_METADATA_PII_KEYS = [
  "customer_name",
  "customer_phone",
  "street_address",
  "shipping_summary",
  "destination_latitude",
  "destination_longitude",
  "pinpoint_note",
  "client_ip",
] as const

/** Shipment destination_snapshot keys that are kept. */
const SHIPMENT_SNAPSHOT_KEEP = ["city", "district", "province", "postalCode"]

export function erasedEmailFor(customerId: string): string {
  return `dihapus+${customerId}@anonim.invalid`
}

export interface AnonymizeCustomerInput {
  customerId: string
  confirmEmail: string
  reason: string
  actorUserId: string
  actorEmail: string
  ipAddress: string | null
}

export interface AnonymizeCustomerResult {
  customer_id: string
  erased_at: string
  counts: Record<string, number>
  media: { deleted: number; skipped: number; failed: number }
}

type Db = Pick<PoolClient, "query">

async function run(db: Db, sql: string, params: unknown[]): Promise<number> {
  const result = await db.query(sql, params)
  return result.rowCount ?? 0
}

async function loadCustomer(db: Db, customerId: string) {
  const { rows } = await db.query<{ id: string; email: string | null; metadata: Record<string, unknown> | null; deleted_at: Date | null }>(
    `SELECT id, email, metadata, deleted_at FROM customer WHERE id = $1 FOR UPDATE`,
    [customerId]
  )
  const customer = rows[0]
  if (!customer) {
    throw new AdminCustomerError(404, "CUSTOMER_NOT_FOUND", "Pelanggan tidak ditemukan.")
  }
  if (customer.metadata && customer.metadata.erased_at) {
    throw new AdminCustomerError(409, "CUSTOMER_ALREADY_ERASED", "Data pribadi pelanggan ini sudah dihapus.")
  }
  if (customer.deleted_at) {
    throw new AdminCustomerError(404, "CUSTOMER_NOT_FOUND", "Pelanggan tidak ditemukan.")
  }
  return customer
}

/** Orders and return claims still in progress block erasure: the data is needed to finish them. */
async function assertNothingOpen(db: Db, orderIds: string[]): Promise<void> {
  if (orderIds.length === 0) return
  const open = await db.query<{ display_id: string }>(
    `SELECT display_id::text AS display_id FROM "order"
     WHERE id = ANY($1)
       AND status <> 'canceled'
       AND COALESCE(metadata->>'shipping_status', 'awaiting_shipment') NOT IN ('delivered', 'returned')`,
    [orderIds]
  )
  if (open.rows.length > 0) {
    const list = open.rows.map((r) => `#${r.display_id}`).join(", ")
    throw new AdminCustomerError(
      409,
      "CUSTOMER_HAS_OPEN_ORDERS",
      `Masih ada pesanan yang belum selesai (${list}). Selesaikan atau batalkan dulu sebelum menghapus data pribadi.`
    )
  }
  const claims = await db.query<{ display_id: string }>(
    `SELECT display_id FROM interdispo_return_claims
     WHERE order_id = ANY($1) AND status IN ('pending_review', 'approved')`,
    [orderIds]
  )
  if (claims.rows.length > 0) {
    throw new AdminCustomerError(
      409,
      "CUSTOMER_HAS_OPEN_RETURNS",
      "Masih ada klaim retur yang sedang diproses. Selesaikan dulu sebelum menghapus data pribadi."
    )
  }
}

async function eraseAuth(db: Db, customerIds: string[], email: string): Promise<number> {
  // Only customer identities: an admin account sharing the email keeps its login.
  const { rows } = await db.query<{ id: string }>(
    `SELECT ai.id FROM auth_identity ai
     WHERE ai.app_metadata->>'customer_id' = ANY($1)
        OR (NOT (COALESCE(ai.app_metadata, '{}'::jsonb) ? 'user_id')
            AND EXISTS (SELECT 1 FROM provider_identity pi
                        WHERE pi.auth_identity_id = ai.id
                          AND pi.provider = 'emailpass'
                          AND lower(pi.entity_id) = lower($2)))`,
    [customerIds, email]
  )
  const ids = rows.map((r) => r.id)
  if (ids.length === 0) return 0
  await run(db, `DELETE FROM provider_identity WHERE auth_identity_id = ANY($1)`, [ids])
  return run(db, `DELETE FROM auth_identity WHERE id = ANY($1)`, [ids])
}

const BLANK_ADDRESS_SET = `first_name = '${ERASED_FIRST_NAME}', last_name = '${ERASED_LAST_NAME}',
  company = NULL, address_1 = NULL, address_2 = NULL, phone = NULL, metadata = NULL, updated_at = NOW()`

async function eraseOrders(db: Db, orderIds: string[], erasedEmail: string, erasedAt: string) {
  const counts: Record<string, number> = {}
  if (orderIds.length === 0) return counts
  counts.orders = await run(
    db,
    `UPDATE "order"
     SET email = $2,
         metadata = (COALESCE(metadata, '{}'::jsonb) - $3::text[]) || jsonb_build_object('erased_at', $4::text),
         updated_at = NOW()
     WHERE id = ANY($1)`,
    [orderIds, erasedEmail, [...ORDER_METADATA_PII_KEYS], erasedAt]
  )
  counts.order_addresses = await run(
    db,
    `UPDATE order_address SET ${BLANK_ADDRESS_SET}
     WHERE id IN (SELECT shipping_address_id FROM "order" WHERE id = ANY($1)
                  UNION SELECT billing_address_id FROM "order" WHERE id = ANY($1))`,
    [orderIds]
  )
  counts.fulfillment_addresses = await run(
    db,
    `UPDATE fulfillment_address SET ${BLANK_ADDRESS_SET}
     WHERE id IN (SELECT f.delivery_address_id FROM fulfillment f
                  JOIN order_fulfillment ofl ON ofl.fulfillment_id = f.id
                  WHERE ofl.order_id = ANY($1))`,
    [orderIds]
  )
  counts.order_meta = await run(
    db,
    `UPDATE interdispo_order_meta SET customer_contact = $2, updated_at = NOW() WHERE order_id = ANY($1)`,
    [orderIds, ERASED_PLACEHOLDER]
  )
  counts.notification_logs = await run(
    db,
    `UPDATE interdispo_notification_logs
     SET recipient_email = NULL, recipient_phone = NULL, payload_preview = '{}'::jsonb,
         provider_response = NULL, error_message = NULL, updated_at = NOW()
     WHERE order_id = ANY($1)`,
    [orderIds]
  )
  counts.shipments = await run(
    db,
    `UPDATE interdispo_shipments
     SET destination_snapshot = (SELECT COALESCE(jsonb_object_agg(key, value), '{}'::jsonb)
                                 FROM jsonb_each(destination_snapshot) WHERE key = ANY($2)),
         updated_at = NOW()
     WHERE order_id = ANY($1)`,
    [orderIds, SHIPMENT_SNAPSHOT_KEEP]
  )
  return counts
}

async function eraseReturnClaims(db: Db, customerIds: string[], orderIds: string[]) {
  const { rows } = await db.query<{ unboxing_video_url: string; photo_urls: unknown }>(
    `SELECT unboxing_video_url, photo_urls FROM interdispo_return_claims
     WHERE customer_id = ANY($1) OR order_id = ANY($2) FOR UPDATE`,
    [customerIds, orderIds]
  )
  const mediaUrls: string[] = []
  for (const row of rows) {
    if (row.unboxing_video_url) mediaUrls.push(row.unboxing_video_url)
    if (Array.isArray(row.photo_urls)) {
      mediaUrls.push(...row.photo_urls.filter((u): u is string => typeof u === "string" && u.length > 0))
    }
  }
  const count = await run(
    db,
    `UPDATE interdispo_return_claims
     SET customer_name = $3, customer_contact = $4, description = $4,
         unboxing_video_url = '', photo_urls = '[]'::jsonb, updated_at = NOW()
     WHERE customer_id = ANY($1) OR order_id = ANY($2)`,
    [customerIds, orderIds, `${ERASED_FIRST_NAME} ${ERASED_LAST_NAME}`, ERASED_PLACEHOLDER]
  )
  return { count, mediaUrls }
}

async function eraseCustomerAndCarts(db: Db, customerIds: string[], email: string, erasedEmail: string, erasedAt: string) {
  const counts: Record<string, number> = {}
  counts.customer_addresses = await run(
    db,
    `UPDATE customer_address SET ${BLANK_ADDRESS_SET}, address_name = NULL, deleted_at = COALESCE(deleted_at, NOW())
     WHERE customer_id = ANY($1)`,
    [customerIds]
  )
  const cartScope = `customer_id = ANY($1) OR lower(email) = lower($2)`
  counts.cart_addresses = await run(
    db,
    `UPDATE cart_address SET ${BLANK_ADDRESS_SET}
     WHERE customer_id = ANY($1)
        OR id IN (SELECT shipping_address_id FROM cart WHERE ${cartScope}
                  UNION SELECT billing_address_id FROM cart WHERE ${cartScope})`,
    [customerIds, email]
  )
  counts.carts = await run(
    db,
    `UPDATE cart SET email = $3, metadata = NULL, updated_at = NOW() WHERE ${cartScope}`,
    [customerIds, email, erasedEmail]
  )
  counts.password_reset_tokens = await run(
    db,
    `DELETE FROM interdispo_password_reset_tokens WHERE customer_id = ANY($1)`,
    [customerIds]
  )
  counts.saved_carts = await run(
    db,
    `DELETE FROM interdispo_customer_carts WHERE customer_id = ANY($1)`,
    [customerIds]
  )
  counts.auth_identities = await eraseAuth(db, customerIds, email)
  counts.customers = await run(
    db,
    `UPDATE customer
     SET first_name = $2, last_name = $3, email = $4, phone = NULL, company_name = NULL,
         metadata = jsonb_build_object('erased_at', $5::text),
         deleted_at = NOW(), updated_at = NOW()
     WHERE id = ANY($1)`,
    [customerIds, ERASED_FIRST_NAME, ERASED_LAST_NAME, erasedEmail, erasedAt]
  )
  return counts
}

/**
 * Anonymises one customer and everything tied to them (by customer id or by
 * the same email on guest orders) in a single transaction, then deletes their
 * return videos/photos from storage. Refuses while an order or return is open.
 */
export async function anonymizeCustomer(
  input: AnonymizeCustomerInput,
  pool: Pick<Pool, "connect"> = getPgPool()
): Promise<AnonymizeCustomerResult> {
  const reason = String(input.reason ?? "").trim()
  if (reason.length < 5) {
    throw new AdminCustomerError(400, "ERASURE_REASON_REQUIRED", "Alasan / nomor tiket permintaan wajib diisi.")
  }

  const client = await pool.connect()
  let result: Omit<AnonymizeCustomerResult, "media">
  let mediaUrls: string[] = []
  try {
    await client.query("BEGIN")
    const customer = await loadCustomer(client, input.customerId)
    const email = (customer.email ?? "").trim()
    if (!email || email.toLowerCase() !== String(input.confirmEmail ?? "").trim().toLowerCase()) {
      throw new AdminCustomerError(400, "ERASURE_EMAIL_MISMATCH", "Email konfirmasi tidak cocok dengan email pelanggan.")
    }

    // Guest checkouts create separate customer rows with the same email: the data subject is the email.
    const { rows: customerRows } = await client.query<{ id: string }>(
      `SELECT id FROM customer
       WHERE (id = $1 OR lower(email) = lower($2)) AND deleted_at IS NULL FOR UPDATE`,
      [customer.id, email]
    )
    const customerIds = customerRows.map((r) => r.id)
    const { rows: orderRows } = await client.query<{ id: string }>(
      `SELECT id FROM "order" WHERE customer_id = ANY($1) OR lower(email) = lower($2) FOR UPDATE`,
      [customerIds, email]
    )
    const orderIds = orderRows.map((r) => r.id)
    await assertNothingOpen(client, orderIds)

    const erasedAt = new Date().toISOString()
    const erasedEmail = erasedEmailFor(customer.id)
    const orderCounts = await eraseOrders(client, orderIds, erasedEmail, erasedAt)
    const claims = await eraseReturnClaims(client, customerIds, orderIds)
    mediaUrls = claims.mediaUrls
    const customerCounts = await eraseCustomerAndCarts(client, customerIds, email, erasedEmail, erasedAt)
    const pointsForfeited = await forfeitPointsForErasureInTx(client, customerIds)
    const counts = { ...customerCounts, ...orderCounts, return_claims: claims.count, points_forfeited: pointsForfeited }

    await client.query(
      `INSERT INTO interdispo_privacy_erasure_log (id, customer_id, actor_user_id, actor_email, reason, counts, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
      [
        `erase_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`,
        customer.id,
        input.actorUserId,
        input.actorEmail,
        reason,
        JSON.stringify({ ...counts, media_files: mediaUrls.length }),
        input.ipAddress,
      ]
    )
    await client.query("COMMIT")
    result = { customer_id: customer.id, erased_at: erasedAt, counts }
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined)
    throw err
  } finally {
    client.release()
  }

  // After commit: a storage failure must not undo the database erasure.
  const media = await deleteStoredReturnMedia(mediaUrls)
  return { ...result, media }
}
