import crypto from "crypto"
import { getPgPool } from "../db"
import { hashGuestToken } from "../payments"
import { ReturnsError } from "./types"

export interface VerifiedReturnOrder {
  orderId: string
  displayId: string
  customerId: string | null
  customerName: string
  customerContact: string
  shipmentStatus: string | null
  deliveredAt: Date | string | null
}

function normalizePhoneDigits(val: string): string {
  const digits = val.replace(/\D/g, "")
  if (digits.startsWith("62")) return `0${digits.slice(2)}`
  return digits
}

function safeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase(), "utf8")
  const bufB = Buffer.from(b.toLowerCase(), "utf8")
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

function isContactMatch(
  contactInput: string | undefined,
  candidates: Array<string | null | undefined>
): boolean {
  const trimmed = (contactInput ?? "").trim()
  if (!trimmed) return false
  const lower = trimmed.toLowerCase()
  const inputDigits = normalizePhoneDigits(trimmed)

  for (const cand of candidates) {
    if (!cand) continue
    const cTrim = cand.trim()
    if (!cTrim) continue
    if (cTrim.toLowerCase() === lower) return true
    if (inputDigits.length >= 8 && normalizePhoneDigits(cTrim) === inputDigits) return true
  }
  return false
}

export async function verifyReturnOrderOwnership(
  displayIdInput: string,
  auth: {
    customerId?: string | null
    guestToken?: string
    contact?: string
  }
): Promise<VerifiedReturnOrder> {
  const displayId = displayIdInput.trim().toUpperCase()
  if (!displayId) {
    throw new ReturnsError(400, "INVALID_DISPLAY_ID", "Nomor pesanan wajib diisi.")
  }

  const pool = getPgPool()
  const orderRes = await pool.query<{
    order_id: string
    display_id: string
    customer_id: string | null
    email: string | null
    shipping_address_id: string | null
    metadata: Record<string, unknown> | null
    guest_token_hash: string | null
    customer_contact: string | null
  }>(
    `SELECT o.id AS order_id,
            COALESCE(m.display_id, o.custom_display_id, o.display_id::text) AS display_id,
            o.customer_id,
            o.email,
            o.shipping_address_id,
            o.metadata,
            m.guest_token_hash,
            m.customer_contact
     FROM "order" o
     LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
     WHERE UPPER(COALESCE(m.display_id, o.custom_display_id, o.display_id::text)) = $1
       AND o.deleted_at IS NULL
     LIMIT 1`,
    [displayId]
  )

  const order = orderRes.rows[0]
  if (!order) {
    throw new ReturnsError(404, "ORDER_NOT_FOUND", `Pesanan ${displayId} tidak ditemukan.`)
  }

  const [addrRes, shipRes] = await Promise.all([
    order.shipping_address_id
      ? pool.query<{
          first_name: string | null
          last_name: string | null
          phone: string | null
        }>(
          `SELECT first_name, last_name, phone
           FROM order_address WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
          [order.shipping_address_id]
        )
      : Promise.resolve({ rows: [] }),
    pool.query<{ status: string; delivered_at: Date | string | null }>(
      `SELECT status, delivered_at
       FROM interdispo_shipments
       WHERE order_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [order.order_id]
    ),
  ])

  const addr = addrRes.rows[0]
  const meta = order.metadata ?? {}
  const metaPhone = typeof meta.customer_phone === "string" ? meta.customer_phone : null

  const customerMatch = Boolean(
    auth.customerId && order.customer_id && auth.customerId === order.customer_id
  )
  const tokenMatch = Boolean(
    auth.guestToken &&
      order.guest_token_hash &&
      safeHexEqual(hashGuestToken(auth.guestToken), order.guest_token_hash)
  )
  const contactMatch = isContactMatch(auth.contact, [
    order.email,
    order.customer_contact,
    addr?.phone,
    metaPhone,
  ])

  if (!customerMatch && !tokenMatch && !contactMatch) {
    throw new ReturnsError(
      403,
      "ORDER_OWNERSHIP_FAILED",
      "Anda tidak memiliki akses untuk mengajukan retur pada pesanan ini."
    )
  }

  const customerName =
    [addr?.first_name, addr?.last_name].filter(Boolean).join(" ").trim() ||
    (typeof meta.customer_name === "string" ? meta.customer_name : "Pelanggan Interdispo")
  const customerContact =
    order.customer_contact || order.email || addr?.phone || metaPhone || ""

  const shipment = shipRes.rows[0]
  return {
    orderId: order.order_id,
    displayId: order.display_id,
    customerId: order.customer_id,
    customerName,
    customerContact,
    shipmentStatus: shipment?.status ?? null,
    deliveredAt: shipment?.delivered_at ?? null,
  }
}
