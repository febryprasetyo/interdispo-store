import crypto from "crypto"
import type {
  GuestOrderItemSummary,
  GuestOrderPayload,
  PaymentAttemptRecord,
  PaymentAttemptStatus,
  PaymentChannel,
  PaymentChannelConfig,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPaymentSettingsConfig } from "../cms/unification-store"
import { getPgPool } from "../db"
import {
  getChannelExpiryMinutes,
  getPaymentGatewayProvider,
  getPaymentMode,
  isChannelEnabled,
  processMidtransNotification,
} from "../providers/midtrans"
import { isAttemptNumberConflict, isOnePendingConflict, PAYMENT_IN_PROGRESS_MESSAGE } from "./payment-attempt-conflict"
import { withChargeLease } from "./charge-lease"
import { cancelPendingAttemptsAtGateway } from "./attempt-cancellation"

import { GuestOrderError } from "./guest-order-error"

export { GuestOrderError }

export interface OrderMetaJoinedRow {
  order_id: string
  display_id: string
  guest_token_hash: string
  customer_contact: string
  payment_status: string
  payment_mode: string
  shipping_mode: string
  meta_expires_at: string | Date | null
  order_created_at: string | Date
  order_status: string
  customer_id: string | null
  email: string | null
  shipping_address_id: string | null
  order_metadata: Record<string, unknown> | null
}

interface AttemptDbRow {
  id: string
  order_id: string
  display_id: string
  attempt_no: number
  midtrans_order_id: string
  channel: PaymentChannel
  provider_mode: ProviderMode
  transaction_id: string | null
  payment_type: string
  transaction_status: PaymentAttemptStatus
  gross_amount: string
  instructions: PaymentAttemptRecord["instructions"]
  raw_response: Record<string, unknown> | null
  expires_at: string | Date
  settled_at: string | Date | null
  created_at: string | Date
  updated_at: string | Date
}

function toIso(val: string | Date | null | undefined): string {
  if (!val) return new Date().toISOString()
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString()
}

export function hashGuestToken(token: string): string {
  return crypto.createHash("sha256").update(token.trim()).digest("hex")
}

function safeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase(), "utf8")
  const bufB = Buffer.from(b.toLowerCase(), "utf8")
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

function mapAttemptRow(row: AttemptDbRow): PaymentAttemptRecord {
  return {
    id: row.id,
    order_id: row.order_id,
    display_id: row.display_id,
    attempt_no: row.attempt_no,
    midtrans_order_id: row.midtrans_order_id,
    channel: row.channel,
    provider_mode: row.provider_mode,
    transaction_id: row.transaction_id,
    payment_type: row.payment_type,
    transaction_status: row.transaction_status,
    gross_amount: Number(row.gross_amount),
    instructions: row.instructions,
    raw_response: row.raw_response,
    expires_at: toIso(row.expires_at),
    settled_at: row.settled_at ? toIso(row.settled_at) : null,
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  }
}

export async function loadAuthorizedOrder(
  displayId: string,
  token: string | undefined,
  customerId: string | undefined
): Promise<OrderMetaJoinedRow> {
  const res = await getPgPool().query<OrderMetaJoinedRow>(
    `SELECT
       m.order_id,
       m.display_id,
       m.guest_token_hash,
       m.customer_contact,
       m.payment_status,
       m.payment_mode,
       m.shipping_mode,
       m.expires_at AS meta_expires_at,
       o.created_at AS order_created_at,
       o.status::text AS order_status,
       o.customer_id,
       o.email,
       o.shipping_address_id,
       o.metadata AS order_metadata
     FROM interdispo_order_meta m
     JOIN "order" o ON o.id = m.order_id
     WHERE m.display_id = $1 AND o.deleted_at IS NULL
     LIMIT 1`,
    [displayId]
  )
  const row = res.rows[0]
  if (!row) {
    throw new GuestOrderError(404, "ORDER_NOT_FOUND", `Pesanan ${displayId} tidak ditemukan.`)
  }

  const customerAuthorized = Boolean(customerId && row.customer_id && row.customer_id === customerId)
  const tokenAuthorized = Boolean(token && safeHexEqual(hashGuestToken(token), row.guest_token_hash))
  if (!customerAuthorized && !tokenAuthorized) {
    throw new GuestOrderError(403, "GUEST_TOKEN_INVALID", "Akses ke pesanan tidak valid atau kedaluwarsa.")
  }

  return row
}

async function loadOrderItemsAndTotals(orderRow: OrderMetaJoinedRow): Promise<{
  items: GuestOrderItemSummary[]
  subtotal: number
  discountAmount: number
  pointsDiscountAmount: number
  shippingFee: number
  insuranceFee: number
  grossAmount: number
  customerName: string
  customerPhone: string
  shippingSummary: string
  courierName?: string
  serviceName?: string
}> {
  const pool = getPgPool()
  const [itemsRes, summaryRes, addrRes, shipRes] = await Promise.all([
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
      [orderRow.order_id]
    ),
    pool.query<{ totals: Record<string, unknown> | null }>(
      `SELECT totals FROM order_summary
       WHERE order_id = $1 AND deleted_at IS NULL
       ORDER BY version DESC LIMIT 1`,
      [orderRow.order_id]
    ),
    orderRow.shipping_address_id
      ? pool.query<{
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
          [orderRow.shipping_address_id]
        )
      : Promise.resolve({ rows: [] }),
    pool.query<{
      courier_name: string
      service_name: string
      shipping_fee: string
      insurance_fee: string
    }>(
      `SELECT courier_name, service_name, shipping_fee::text, insurance_fee::text
       FROM interdispo_shipments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [orderRow.order_id]
    ),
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

  const itemsSubtotal = items.reduce((acc, it) => acc + it.subtotal, 0)
  const totals = summaryRes.rows[0]?.totals ?? {}
  const meta = orderRow.order_metadata ?? {}
  const ship = shipRes.rows[0]

  const subtotal = Number(totals.item_subtotal ?? totals.subtotal ?? meta.subtotal ?? itemsSubtotal)
  // discount_total includes the Poin Dispo discount; show it apart from the promo discount.
  const pointsDiscountAmount = Number(meta.points_discount_amount ?? 0)
  const discountAmount = Math.max(0, Number(totals.discount_total ?? meta.discount_amount ?? 0) - pointsDiscountAmount)
  const shippingFee = Number(ship?.shipping_fee ?? totals.shipping_subtotal ?? meta.shipping_fee ?? 0)
  const insuranceFee = Number(ship?.insurance_fee ?? meta.insurance_fee ?? 0)
  const computedTotal = Math.max(0, Math.round(subtotal - discountAmount - pointsDiscountAmount + shippingFee + insuranceFee))
  const grossAmount = Number(totals.total ?? meta.gross_amount ?? computedTotal)

  const addr = addrRes.rows[0]
  const customerName =
    [addr?.first_name, addr?.last_name].filter(Boolean).join(" ").trim() ||
    (typeof meta.customer_name === "string" ? meta.customer_name : "Pelanggan Interdispo")
  const customerPhone = addr?.phone || orderRow.customer_contact
  const shippingSummary = addr
    ? [addr.address_1, addr.city, addr.province, addr.postal_code].filter(Boolean).join(", ")
    : typeof meta.shipping_summary === "string"
      ? meta.shipping_summary
      : ""

  return {
    items,
    subtotal: Math.round(subtotal),
    discountAmount: Math.round(discountAmount),
    pointsDiscountAmount: Math.round(pointsDiscountAmount),
    shippingFee: Math.round(shippingFee),
    insuranceFee: Math.round(insuranceFee),
    grossAmount: Math.round(grossAmount),
    customerName,
    customerPhone,
    shippingSummary,
    courierName: ship?.courier_name ?? (typeof meta.courier_name === "string" ? meta.courier_name : undefined),
    serviceName: ship?.service_name ?? (typeof meta.service_name === "string" ? meta.service_name : undefined),
  }
}

export type GuestOrderDetailResponse = GuestOrderPayload & {
  paymentSettings: {
    qrisExpiryMinutes: number
    ewalletExpiryMinutes: number
    vaExpiryMinutes: number
    autoCancelOnExpiry: boolean
  }
}

export async function getGuestOrderPayload(
  displayId: string,
  token: string | undefined,
  customerId: string | undefined
): Promise<GuestOrderDetailResponse> {
  const orderRow = await loadAuthorizedOrder(displayId, token, customerId)
  const [financials, paymentSettings, attemptRes] = await Promise.all([
    loadOrderItemsAndTotals(orderRow),
    getPaymentSettingsConfig(),
    getPgPool().query<AttemptDbRow>(
      `SELECT * FROM interdispo_payment_attempts
       WHERE order_id = $1
       ORDER BY attempt_no DESC
       LIMIT 1`,
      [orderRow.order_id]
    ),
  ])

  let activeAttempt = attemptRes.rows[0] ? mapAttemptRow(attemptRes.rows[0]) : null
  const enabledChannels: PaymentChannelConfig[] = paymentSettings.channels
    .filter((c) => c.enabled)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)

  const paymentMode = getPaymentMode()
  if (activeAttempt?.transaction_status === "pending" && paymentMode === "live") {
    try {
      const st = await getPaymentGatewayProvider().getStatus(activeAttempt.midtrans_order_id)
      if (st.transaction_status !== "pending") {
        await processMidtransNotification({
          order_id: activeAttempt.midtrans_order_id, status_code: "200",
          gross_amount: st.gross_amount, transaction_status: st.transaction_status,
          fraud_status: st.fraud_status, payment_type: st.payment_type, transaction_id: st.transaction_id ?? undefined,
        })
        const refreshed = await getPgPool().query<AttemptDbRow>(`SELECT * FROM interdispo_payment_attempts WHERE id = $1`, [activeAttempt.id])
        if (refreshed.rows[0]) activeAttempt = mapAttemptRow(refreshed.rows[0])
        orderRow.payment_status = activeAttempt.transaction_status
      }
    } catch { /* fallback to DB state */ }
  }
  const status = (activeAttempt?.transaction_status ?? orderRow.payment_status ?? "awaiting_method") as PaymentAttemptStatus

  return {
    order_id: orderRow.order_id,
    display_id: orderRow.display_id,
    status,
    payment_status: orderRow.payment_status,
    payment_mode: paymentMode,
    shipping_mode: (orderRow.shipping_mode === "live" ? "live" : "mock") as ProviderMode,
    subtotal: financials.subtotal,
    discount_amount: financials.discountAmount,
    points_discount_amount: financials.pointsDiscountAmount,
    shipping_fee: financials.shippingFee,
    insurance_fee: financials.insuranceFee,
    gross_amount: financials.grossAmount,
    expires_at: activeAttempt?.expires_at ?? (orderRow.meta_expires_at ? toIso(orderRow.meta_expires_at) : toIso(orderRow.order_created_at)),
    created_at: toIso(orderRow.order_created_at),
    customer_name: financials.customerName,
    customer_email: orderRow.email ?? "",
    customer_phone: financials.customerPhone,
    shipping_summary: financials.shippingSummary,
    courier_name: financials.courierName,
    service_name: financials.serviceName,
    items: financials.items,
    active_attempt: activeAttempt,
    active_instruction: activeAttempt?.instructions ?? null,
    enabled_channels: enabledChannels,
    paymentSettings: {
      qrisExpiryMinutes: paymentSettings.qrisExpiryMinutes,
      ewalletExpiryMinutes: paymentSettings.ewalletExpiryMinutes,
      vaExpiryMinutes: paymentSettings.vaExpiryMinutes,
      autoCancelOnExpiry: paymentSettings.autoCancelOnExpiry,
    },
  }
}

export async function chargeGuestOrder(params: {
  displayId: string
  channel: PaymentChannel
  cardTokenId?: string
  token?: string
  customerId?: string
}): Promise<{ attempt: PaymentAttemptRecord; paymentMode: ProviderMode }> {
  const orderRow = await loadAuthorizedOrder(params.displayId, params.token, params.customerId)
  if (orderRow.order_status === "canceled") {
    throw new GuestOrderError(409, "ORDER_CANCELED", "Pesanan telah dibatalkan dan tidak dapat dibayar.")
  }
  if (orderRow.payment_status === "settlement") {
    throw new GuestOrderError(409, "ORDER_ALREADY_PAID", "Pesanan sudah lunas.")
  }

  const paymentSettings = await getPaymentSettingsConfig()
  if (!isChannelEnabled(params.channel, paymentSettings)) {
    throw new GuestOrderError(400, "CHANNEL_DISABLED", `Kanal pembayaran "${params.channel}" sedang tidak aktif.`)
  }

  return withChargeLease(orderRow.order_id, async () => {
    const financials = await loadOrderItemsAndTotals(orderRow)
    const pool = getPgPool()
    const maxRes = await pool.query<{ max_no: number | null }>(
      `SELECT MAX(attempt_no) AS max_no FROM interdispo_payment_attempts WHERE order_id = $1`,
      [orderRow.order_id]
    )
    const attemptNo = (maxRes.rows[0]?.max_no ?? 0) + 1
    const midtransOrderId = `${orderRow.display_id}-${attemptNo}`
    const expiryMinutes = getChannelExpiryMinutes(params.channel, paymentSettings)

    // FR-04: cancel the previous attempt at Midtrans before issuing a new payment code.
    await cancelPendingAttemptsAtGateway(orderRow.order_id)

    const provider = getPaymentGatewayProvider()
    const chargeRes = await provider.charge({
      orderId: orderRow.order_id,
      displayId: orderRow.display_id,
      attemptNo,
      midtransOrderId,
      channel: params.channel,
      grossAmount: financials.grossAmount,
      expiryMinutes,
      customer: {
        name: financials.customerName,
        email: orderRow.email || "guest@interdispo.id",
        phone: financials.customerPhone,
      },
      items: financials.items.map((it) => ({
        id: it.id ?? it.sku,
        title: it.title,
        sku: it.sku,
        price: it.unit_price,
        quantity: it.quantity,
      })),
      cardTokenId: params.cardTokenId,
    })

    const attemptId = `pa_${crypto.randomUUID()}`
    const insertRes = await pool.query<AttemptDbRow>(
      `INSERT INTO interdispo_payment_attempts (
         id, order_id, display_id, attempt_no, midtrans_order_id, channel, provider_mode,
         transaction_id, payment_type, transaction_status, gross_amount, instructions,
         raw_response, expires_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13::jsonb, $14)
       RETURNING *`,
      [
        attemptId,
        orderRow.order_id,
        orderRow.display_id,
        attemptNo,
        midtransOrderId,
        params.channel,
        provider.mode,
        chargeRes.transaction_id,
        chargeRes.payment_type,
        "pending",
        financials.grossAmount,
        JSON.stringify(chargeRes.instruction),
        JSON.stringify(chargeRes.raw_response),
        chargeRes.expires_at,
      ]
    ).catch((err: unknown) => {
      throw isOnePendingConflict(err) || isAttemptNumberConflict(err) ? new GuestOrderError(409, "PAYMENT_IN_PROGRESS", PAYMENT_IN_PROGRESS_MESSAGE) : err
    })

    await pool.query(
      `UPDATE interdispo_order_meta
       SET payment_status = 'pending', payment_mode = $2, expires_at = $3, updated_at = NOW()
       WHERE order_id = $1`,
      [orderRow.order_id, provider.mode, chargeRes.expires_at]
    )

    return {
      attempt: mapAttemptRow(insertRes.rows[0]),
      paymentMode: provider.mode,
    }
  })
}

export async function simulateGuestOrderPayment(params: {
  displayId: string
  action: "settlement" | "expire" | "cancel"
  token?: string
  customerId?: string
}): Promise<{ ok: boolean; status: string; attempt: PaymentAttemptRecord | null }> {
  if (getPaymentMode() === "live") {
    throw new GuestOrderError(
      403,
      "SIMULATOR_DISABLED_IN_LIVE",
      "Simulasi pembayaran tidak tersedia pada mode produksi."
    )
  }

  const orderRow = await loadAuthorizedOrder(params.displayId, params.token, params.customerId)
  const pool = getPgPool()
  const attemptRes = await pool.query<AttemptDbRow>(
    `SELECT * FROM interdispo_payment_attempts
     WHERE order_id = $1
     ORDER BY (transaction_status = 'pending') DESC, attempt_no DESC
     LIMIT 1`,
    [orderRow.order_id]
  )
  const attempt = attemptRes.rows[0]
  if (!attempt) {
    throw new GuestOrderError(400, "NO_PAYMENT_ATTEMPT", "Belum ada instruksi pembayaran yang dibuat.")
  }

  const result = await processMidtransNotification({
    order_id: attempt.midtrans_order_id,
    status_code: params.action === "settlement" ? "200" : "202",
    gross_amount: `${Number(attempt.gross_amount)}.00`,
    transaction_status: params.action,
    fraud_status: "accept",
    payment_type: attempt.payment_type,
    transaction_id: attempt.transaction_id ?? undefined,
  })

  const updatedRes = await pool.query<AttemptDbRow>(
    `SELECT * FROM interdispo_payment_attempts WHERE id = $1 LIMIT 1`,
    [attempt.id]
  )

  return {
    ok: result.ok,
    status: result.status,
    attempt: updatedRes.rows[0] ? mapAttemptRow(updatedRes.rows[0]) : null,
  }
}
