import crypto from "crypto"
import type {
  BiteshipShipmentRecord,
  BiteshipTrackingEvent,
  GuestOrderItemSummary,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getStoreBrandingPolicies } from "../cms/unification-store"
import { getPgPool } from "../db"
import { hashGuestToken } from "../payments"
import {
  type ShipmentDbRow,
  getShippingMode,
  getShippingProvider,
  mapShipmentRow,
} from "../providers/biteship"
import { getPaymentMode } from "../providers/midtrans"
import { verifyTrackingToken } from "./tracking-token"
import { CheckoutError, type TrackOrderInput, type TrackOrderResult } from "./types"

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

function isContactAuthorized(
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

export async function trackOrder(input: TrackOrderInput): Promise<TrackOrderResult> {
  const pool = getPgPool()
  const displayId = input.displayId.trim().toUpperCase()

  const orderRes = await pool.query<{
    order_id: string
    display_id: string
    guest_token_hash: string
    customer_contact: string
    payment_status: string
    order_status: string
    email: string | null
    shipping_address_id: string | null
    created_at: Date | string
    metadata: Record<string, unknown> | null
  }>(
    `SELECT
       m.order_id, m.display_id, m.guest_token_hash, m.customer_contact,
       m.payment_status, o.status::text AS order_status, o.email,
       o.shipping_address_id, o.created_at, o.metadata
     FROM interdispo_order_meta m
     JOIN "order" o ON o.id = m.order_id
     WHERE UPPER(m.display_id) = $1 AND o.deleted_at IS NULL
     LIMIT 1`,
    [displayId]
  )

  const order = orderRes.rows[0]
  if (!order) {
    throw new CheckoutError(404, "ORDER_NOT_FOUND", `Pesanan ${displayId} tidak ditemukan.`)
  }

  const addrRes = order.shipping_address_id
    ? await pool.query<{
        first_name: string | null
        last_name: string | null
        address_1: string | null
        city: string | null
        province: string | null
        postal_code: string | null
        phone: string | null
      }>(
        `SELECT first_name, last_name, address_1, city, province, postal_code, phone
         FROM order_address WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
        [order.shipping_address_id]
      )
    : { rows: [] }

  const addr = addrRes.rows[0]
  const meta = order.metadata ?? {}

  const tokenOk = Boolean(
    input.guestToken && safeHexEqual(hashGuestToken(input.guestToken), order.guest_token_hash)
  )
  const signedTokenOk = Boolean(
    input.guestToken && verifyTrackingToken(input.guestToken, order.display_id).valid
  )
  const contactOk = isContactAuthorized(input.contact, [
    order.email,
    order.customer_contact,
    addr?.phone,
    typeof meta.customer_phone === "string" ? meta.customer_phone : null,
  ])

  if (!tokenOk && !signedTokenOk && !contactOk) {
    throw new CheckoutError(
      403,
      "TRACKING_AUTH_FAILED",
      "Email, nomor telepon, atau token pesanan tidak cocok dengan data pesanan."
    )
  }

  const [itemsRes, shipRes, brandingPolicies] = await Promise.all([
    pool.query<{
      id: string
      title: string
      variant_title: string | null
      variant_sku: string | null
      quantity: string
      unit_price: string
      thumbnail: string | null
    }>(
      `SELECT oli.id, oli.title, oli.variant_title, oli.variant_sku, oi.quantity::text, oli.unit_price::text, oli.thumbnail
       FROM order_item oi
       JOIN order_line_item oli ON oli.id = oi.item_id
       WHERE oi.order_id = $1 AND oi.deleted_at IS NULL AND oli.deleted_at IS NULL`,
      [order.order_id]
    ),
    pool.query<ShipmentDbRow>(
      `SELECT * FROM interdispo_shipments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [order.order_id]
    ),
    getStoreBrandingPolicies(),
  ])

  const items: GuestOrderItemSummary[] = itemsRes.rows.map((r) => {
    const qty = Math.max(1, Math.round(Number(r.quantity)))
    const unitPrice = Math.round(Number(r.unit_price))
    return {
      id: r.id,
      title: r.title,
      variant_title: r.variant_title,
      sku: r.variant_sku ?? "",
      quantity: qty,
      unit_price: unitPrice,
      subtotal: qty * unitPrice,
      thumbnail: r.thumbnail,
    }
  })

  const shipment: BiteshipShipmentRecord | null = shipRes.rows[0]
    ? mapShipmentRow(shipRes.rows[0])
    : null

  let trackingHistory: BiteshipTrackingEvent[] = shipment?.tracking_history ?? []
  if (shipment) {
    try {
      const liveTracking = await getShippingProvider().getTracking(
        shipment.biteship_order_id ?? shipment.id
      )
      if (liveTracking.length > 0) {
        trackingHistory = liveTracking
      }
    } catch {
      // Keep stored tracking_history if live query fails
    }
  }

  const returnClaimWindowHours = brandingPolicies.businessRules.returnClaimWindowHours || 72
  const deliveredAtMs = shipment?.delivered_at ? new Date(shipment.delivered_at).getTime() : NaN
  const returnEligible =
    shipment?.status === "delivered" &&
    Number.isFinite(deliveredAtMs) &&
    Date.now() - deliveredAtMs <= returnClaimWindowHours * 60 * 60 * 1000

  const customerName =
    [addr?.first_name, addr?.last_name].filter(Boolean).join(" ").trim() ||
    (typeof meta.customer_name === "string" ? meta.customer_name : "Pelanggan Interdispo")
  const shippingSummary = addr
    ? [addr.address_1, addr.city, addr.province, addr.postal_code].filter(Boolean).join(", ")
    : typeof meta.shipping_summary === "string"
      ? meta.shipping_summary
      : ""

  return {
    orderId: order.order_id,
    displayId: order.display_id,
    status: order.order_status,
    paymentStatus: order.payment_status,
    shippingStatus: shipment?.status ?? "awaiting_shipment",
    paymentMode: getPaymentMode() as ProviderMode,
    shippingMode: getShippingMode() as ProviderMode,
    createdAt:
      order.created_at instanceof Date
        ? order.created_at.toISOString()
        : new Date(order.created_at).toISOString(),
    customerName,
    shippingSummary,
    subtotal: Math.round(Number(meta.subtotal ?? items.reduce((s, i) => s + i.subtotal, 0))),
    discountAmount: Math.round(Number(meta.discount_amount ?? 0)),
    pointsDiscountAmount: Math.round(Number(meta.points_discount_amount ?? 0)),
    shippingFee: Math.round(Number(shipment?.shipping_fee ?? meta.shipping_fee ?? 0)),
    insuranceFee: Math.round(Number(shipment?.insurance_fee ?? meta.insurance_fee ?? 0)),
    grossAmount: Math.round(Number(meta.gross_amount ?? 0)),
    courierCode: shipment?.courier_code ?? (typeof meta.courier_code === "string" ? meta.courier_code : ""),
    courierName: shipment?.courier_name ?? (typeof meta.courier_name === "string" ? meta.courier_name : ""),
    serviceName: shipment?.service_name ?? (typeof meta.service_name === "string" ? meta.service_name : ""),
    waybillId: shipment?.waybill_id ?? null,
    deliveredAt: shipment?.delivered_at ?? null,
    returnEligible,
    returnClaimWindowHours,
    items,
    shipment,
    tracking_history: trackingHistory,
  }
}
