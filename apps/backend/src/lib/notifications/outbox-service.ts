import crypto from "crypto"
import type {
  NotificationChannel,
  NotificationLogStatus,
  NotificationProviderName,
  NotificationRecipientScope,
  NotificationTriggerSource,
  OrderNotificationLogRecord,
  OrderNotificationsResponse,
  ResendWaConfirmationResponse,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { signTrackingToken } from "../checkout/tracking-token"
import { getPgPool } from "../db"
import {
  buildGuestPaymentConfirmationMessage,
  normalizeIndonesianPhone,
  resolveWhatsAppProviderName,
} from "./index"
import { WA_MAX_ATTEMPTS, enqueueWaNotificationJob } from "./queue"
import type { OrderConfirmationItem } from "./types"
import { redactPreview } from "../compliance/redact"

const RESEND_COOLDOWN_SECONDS = 30

export interface OrderNotificationContextRow {
  order_id: string
  display_id: string
  customer_id: string | null
  payment_status: string
  customer_contact: string | null
  email: string | null
  metadata: Record<string, unknown> | null
  first_name: string | null
  last_name: string | null
  phone: string | null
  addr_metadata?: Record<string, unknown> | null
}

export interface NotificationLogDbRow {
  id: string
  order_id: string
  display_id: string
  recipient_scope: string
  event_type: string
  channel: string
  trigger_source: string
  provider: string
  recipient_phone: string | null
  recipient_email?: string | null
  idempotency_key: string
  status: string
  attempt_count: number
  max_attempts: number
  provider_message_id: string | null
  error_message: string | null
  payload_preview: Record<string, unknown> | null
  triggered_by: string | null
  sent_at: Date | string | null
  created_at: Date | string
  updated_at: Date | string
}

export interface EnqueueNotificationResult {
  enqueued: boolean
  skipped: boolean
  reason?: string
  log?: OrderNotificationLogRecord
}

/** Structured error for notification outbox & admin resend validation. */
export class NotificationOutboxError extends Error {
  readonly statusCode: number
  readonly code: string

  constructor(statusCode: number, code: string, message: string) {
    super(message)
    this.name = "NotificationOutboxError"
    this.statusCode = statusCode
    this.code = code
  }
}

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

export function mapNotificationLogRow(row: NotificationLogDbRow): OrderNotificationLogRecord {
  const channel: NotificationChannel = row.channel === "email" ? "email" : "whatsapp"
  return {
    id: row.id,
    order_id: row.order_id,
    display_id: row.display_id,
    recipient_scope: row.recipient_scope as NotificationRecipientScope,
    event_type: row.event_type,
    channel,
    trigger_source: row.trigger_source as NotificationTriggerSource,
    provider: row.provider as NotificationProviderName,
    recipient_phone: row.recipient_phone ?? null,
    recipient_email: row.recipient_email ?? null,
    idempotency_key: row.idempotency_key,
    status: row.status as NotificationLogStatus,
    attempt_count: Number(row.attempt_count ?? 0),
    max_attempts: Number(row.max_attempts ?? WA_MAX_ATTEMPTS),
    provider_message_id: row.provider_message_id ?? null,
    error_message: row.error_message ?? null,
    payload_preview: row.payload_preview ?? null,
    triggered_by: row.triggered_by ?? null,
    sent_at: row.sent_at ? toIsoString(row.sent_at) : null,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  }
}

export function resolveOrderRecipientEmail(order: OrderNotificationContextRow): string | null {
  const addrEmail =
    order.addr_metadata && typeof order.addr_metadata.email === "string"
      ? order.addr_metadata.email
      : null
  const metaEmail =
    order.metadata && typeof order.metadata.customer_email === "string"
      ? order.metadata.customer_email
      : null
  const candidates = [order.email, addrEmail, metaEmail, order.customer_contact]

  for (const candidate of candidates) {
    const trimmed = candidate?.trim()
    if (!trimmed) continue
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return trimmed.toLowerCase()
    }
  }
  return null
}

function resolveNormalizedPhone(order: OrderNotificationContextRow): string | null {
  const metaPhone =
    order.metadata && typeof order.metadata.customer_phone === "string"
      ? order.metadata.customer_phone
      : null
  const candidates = [order.phone, metaPhone, order.customer_contact]

  for (const candidate of candidates) {
    if (!candidate || candidate.includes("@")) continue
    try {
      return normalizeIndonesianPhone(candidate)
    } catch {
      // Try next phone candidate
    }
  }
  return null
}

export async function loadOrderNotificationContext(
  orderIdOrDisplayId: string
): Promise<OrderNotificationContextRow | null> {
  const pool = getPgPool()
  const key = orderIdOrDisplayId.trim()
  if (!key) return null

  const res = await pool.query<OrderNotificationContextRow>(
    `SELECT
       m.order_id,
       m.display_id,
       o.customer_id,
       m.payment_status,
       m.customer_contact,
       o.email,
       o.metadata,
       oa.first_name,
       oa.last_name,
       oa.phone,
       oa.metadata AS addr_metadata
     FROM interdispo_order_meta m
     JOIN "order" o ON o.id = m.order_id
     LEFT JOIN order_address oa ON oa.id = o.shipping_address_id AND oa.deleted_at IS NULL
     WHERE (m.order_id = $1 OR UPPER(m.display_id) = UPPER($1))
       AND o.deleted_at IS NULL
     LIMIT 1`,
    [key]
  )
  return res.rows[0] ?? null
}

export async function loadOrderItemsAndGrossAmount(
  order: OrderNotificationContextRow
): Promise<{ items: OrderConfirmationItem[]; grossAmount: number }> {
  const pool = getPgPool()
  const [itemsRes, attemptRes] = await Promise.all([
    pool.query<{ title: string; quantity: string }>(
      `SELECT oli.title, oi.quantity::text AS quantity
       FROM order_item oi
       JOIN order_line_item oli ON oli.id = oi.item_id
       WHERE oi.order_id = $1 AND oi.deleted_at IS NULL AND oli.deleted_at IS NULL`,
      [order.order_id]
    ),
    pool.query<{ gross_amount: string }>(
      `SELECT gross_amount::text AS gross_amount
       FROM interdispo_payment_attempts
       WHERE order_id = $1 AND transaction_status = 'settlement'
       ORDER BY settled_at DESC NULLS LAST, updated_at DESC
       LIMIT 1`,
      [order.order_id]
    ),
  ])

  const items: OrderConfirmationItem[] = itemsRes.rows.map((r) => ({
    title: r.title,
    quantity: Math.max(1, Math.round(Number(r.quantity))),
  }))

  const attemptGross = Number(attemptRes.rows[0]?.gross_amount ?? 0)
  const metaGross =
    order.metadata && order.metadata.gross_amount !== undefined
      ? Number(order.metadata.gross_amount)
      : 0
  const grossAmount = Math.round(attemptGross > 0 ? attemptGross : metaGross)

  return { items, grossAmount }
}

async function insertAndEnqueuePaymentPaidNotification(params: {
  order: OrderNotificationContextRow
  recipientPhone: string
  idempotencyKey: string
  triggerSource: NotificationTriggerSource
  triggeredBy: string | null
}): Promise<{ inserted: boolean; log: OrderNotificationLogRecord | null }> {
  const pool = getPgPool()
  const { order, recipientPhone, idempotencyKey, triggerSource, triggeredBy } = params
  const provider = resolveWhatsAppProviderName()
  const { items, grossAmount } = await loadOrderItemsAndGrossAmount(order)

  const buyerName =
    [order.first_name, order.last_name].filter(Boolean).join(" ").trim() ||
    (order.metadata && typeof order.metadata.customer_name === "string"
      ? order.metadata.customer_name
      : null)

  const trackingToken = signTrackingToken(order.display_id)
  const composed = buildGuestPaymentConfirmationMessage({
    buyerName,
    displayId: order.display_id,
    items,
    grossAmount,
    trackingToken,
  })

  const payloadPreview = {
    displayId: order.display_id,
    buyerName: composed.templateParams.buyerName,
    itemSummary: composed.templateParams.itemSummary,
    grossAmountFormatted: composed.templateParams.grossAmountFormatted,
    magicLinkUrl: composed.templateParams.magicLinkUrl,
  }

  const insertRes = await pool.query<NotificationLogDbRow>(
    `INSERT INTO interdispo_notification_logs (
       order_id, display_id, recipient_scope, event_type, channel,
       trigger_source, provider, recipient_phone, idempotency_key,
       status, attempt_count, max_attempts, payload_preview, triggered_by
     )
     VALUES ($1, $2, 'guest', 'payment_paid', 'whatsapp', $3, $4, $5, $6, 'queued', 0, $7, $8::jsonb, $9)
     ON CONFLICT (idempotency_key) DO NOTHING
     RETURNING *`,
    [
      order.order_id,
      order.display_id,
      triggerSource,
      provider,
      recipientPhone,
      idempotencyKey,
      WA_MAX_ATTEMPTS,
      JSON.stringify(redactPreview(payloadPreview)),
      triggeredBy,
    ]
  )

  if ((insertRes.rowCount ?? insertRes.rows.length) === 0 || !insertRes.rows[0]) {
    return { inserted: false, log: null }
  }

  const log = mapNotificationLogRow(insertRes.rows[0])
  try {
    await enqueueWaNotificationJob(
      {
        logId: log.id,
        orderId: order.order_id,
        displayId: order.display_id,
        recipientPhone,
        provider,
        sendInput: {
          toPhone: recipientPhone,
          textBody: composed.textBody,
          templateParams: composed.templateParams,
        },
      },
      idempotencyKey
    )
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err)
    await pool.query(
      `UPDATE interdispo_notification_logs
       SET status = 'failed', error_message = $2, updated_at = NOW()
       WHERE id = $1`,
      [log.id, errMsg.slice(0, 1000)]
    )
    throw err
  }

  return { inserted: true, log }
}

/**
 * Enqueues a guest WhatsApp payment confirmation idempotently after Midtrans settlement commit.
 */
export async function enqueueGuestPaymentConfirmation(
  orderId: string
): Promise<EnqueueNotificationResult> {
  const order = await loadOrderNotificationContext(orderId)
  if (!order) {
    return { enqueued: false, skipped: true, reason: "order_not_found" }
  }

  const allowCustomerNotif = process.env.ENABLE_CUSTOMER_WA_NOTIF === "true"
  if (order.customer_id !== null && !allowCustomerNotif) {
    return { enqueued: false, skipped: true, reason: "not_guest_order" }
  }

  const recipientPhone = resolveNormalizedPhone(order)
  if (!recipientPhone) {
    return { enqueued: false, skipped: true, reason: "missing_recipient_phone" }
  }

  const idempotencyKey = `notif:${order.order_id}:payment_paid:wa`
  const { inserted, log } = await insertAndEnqueuePaymentPaidNotification({
    order,
    recipientPhone,
    idempotencyKey,
    triggerSource: "webhook",
    triggeredBy: null,
  })

  if (!inserted || !log) {
    return { enqueued: false, skipped: true, reason: "duplicate_idempotency_key" }
  }

  return { enqueued: true, skipped: false, log }
}

/**
 * Returns WhatsApp notification delivery logs for an order (accepts order_id or display_id).
 */
export async function getOrderNotificationLogs(
  orderIdOrDisplayId: string
): Promise<OrderNotificationsResponse | null> {
  const order = await loadOrderNotificationContext(orderIdOrDisplayId)
  if (!order) {
    return null
  }

  const pool = getPgPool()
  const logsRes = await pool.query<NotificationLogDbRow>(
    `SELECT *
     FROM interdispo_notification_logs
     WHERE order_id = $1
     ORDER BY created_at DESC`,
    [order.order_id]
  )

  const waybillRes = await pool.query<{ waybill_id: string | null }>(
    `SELECT waybill_id
     FROM interdispo_shipments
     WHERE order_id = $1 AND status <> 'cancelled' AND waybill_id IS NOT NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [order.order_id]
  ).catch(() => ({ rows: [] as Array<{ waybill_id: string | null }> }))

  return {
    order_id: order.order_id,
    display_id: order.display_id,
    is_guest: order.customer_id === null,
    payment_status: order.payment_status,
    has_waybill: Boolean(waybillRes.rows[0]?.waybill_id),
    recipient_phone: resolveNormalizedPhone(order),
    recipient_email: resolveOrderRecipientEmail(order),
    notifications: logsRes.rows.map(mapNotificationLogRow),
  }
}

/**
 * Manually re-enqueues a WhatsApp payment confirmation from Admin with validation and cooldown.
 */
export async function resendGuestPaymentConfirmation(
  orderIdOrDisplayId: string,
  triggeredBy?: string | null
): Promise<ResendWaConfirmationResponse> {
  const order = await loadOrderNotificationContext(orderIdOrDisplayId)
  if (!order) {
    throw new NotificationOutboxError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
  }

  if (order.payment_status !== "settlement") {
    throw new NotificationOutboxError(
      400,
      "ORDER_NOT_SETTLED",
      "Konfirmasi WhatsApp hanya dapat dikirim ulang untuk pesanan berstatus lunas (settlement)."
    )
  }

  if (order.customer_id !== null) {
    throw new NotificationOutboxError(
      400,
      "NOT_GUEST_ORDER",
      "Kirim ulang konfirmasi WhatsApp saat ini hanya tersedia untuk pesanan tamu (guest)."
    )
  }

  const recipientPhone = resolveNormalizedPhone(order)
  if (!recipientPhone) {
    throw new NotificationOutboxError(
      400,
      "MISSING_RECIPIENT_PHONE",
      "Nomor WhatsApp penerima tidak tersedia atau tidak valid."
    )
  }

  const pool = getPgPool()
  const cooldownRes = await pool.query<{ id: string }>(
    `SELECT id
     FROM interdispo_notification_logs
     WHERE order_id = $1
       AND channel = 'whatsapp'
       AND event_type = 'payment_paid'
       AND status IN ('queued', 'processing', 'retrying', 'sent')
       AND created_at > NOW() - ($2::text || ' seconds')::interval
     LIMIT 1`,
    [order.order_id, String(RESEND_COOLDOWN_SECONDS)]
  )

  if (cooldownRes.rows.length > 0) {
    throw new NotificationOutboxError(
      429,
      "RESEND_COOLDOWN_ACTIVE",
      `Harap tunggu ${RESEND_COOLDOWN_SECONDS} detik sebelum mengirim ulang konfirmasi WhatsApp.`
    )
  }

  const idempotencyKey = `notif:${order.order_id}:payment_paid:wa:resend:${crypto.randomUUID()}`
  const { log } = await insertAndEnqueuePaymentPaidNotification({
    order,
    recipientPhone,
    idempotencyKey,
    triggerSource: "admin_resend",
    triggeredBy: triggeredBy ?? null,
  })

  if (!log) {
    throw new NotificationOutboxError(
      500,
      "RESEND_ENQUEUE_FAILED",
      "Gagal mencatat antrean kirim ulang konfirmasi WhatsApp."
    )
  }

  return { ok: true, log }
}
