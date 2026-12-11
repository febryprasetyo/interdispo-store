import crypto from "crypto"
import type {
  NotificationEventType,
  NotificationRecipientScope,
  NotificationTriggerSource,
  OrderNotificationLogRecord,
  ResendEmailNotificationResponse,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { signTrackingToken } from "../checkout/tracking-token"
import { getPgPool } from "../db"
import { EMAIL_MAX_ATTEMPTS, enqueueEmailNotificationJob } from "./email-queue"
import { buildPaymentPaidEmail, buildShipmentDispatchedEmail } from "./email-templates"
import type { ComposedEmailMessage } from "./email-types"
import {
  type EnqueueNotificationResult,
  type NotificationLogDbRow,
  NotificationOutboxError,
  type OrderNotificationContextRow,
  loadOrderItemsAndGrossAmount,
  loadOrderNotificationContext,
  mapNotificationLogRow,
  resolveOrderRecipientEmail,
} from "./outbox-service"
import { redactPreview } from "../compliance/redact"

const RESEND_COOLDOWN_SECONDS = 30

export interface ShipmentEmailContext {
  waybillId: string
  courierName: string
  courierServiceName?: string | null
}

function resolveBuyerName(order: OrderNotificationContextRow): string | null {
  return (
    [order.first_name, order.last_name].filter(Boolean).join(" ").trim() ||
    (order.metadata && typeof order.metadata.customer_name === "string"
      ? order.metadata.customer_name
      : null)
  )
}

async function insertAndEnqueueEmailNotification(params: {
  order: OrderNotificationContextRow
  eventType: NotificationEventType
  recipientEmail: string
  idempotencyKey: string
  triggerSource: NotificationTriggerSource
  triggeredBy: string | null
  composed: ComposedEmailMessage
  payloadPreview: Record<string, unknown>
}): Promise<{ inserted: boolean; log: OrderNotificationLogRecord | null }> {
  const pool = getPgPool()
  const {
    order,
    eventType,
    recipientEmail,
    idempotencyKey,
    triggerSource,
    triggeredBy,
    composed,
    payloadPreview,
  } = params

  const recipientScope: NotificationRecipientScope =
    order.customer_id === null ? "guest" : "customer"

  const insertRes = await pool.query<NotificationLogDbRow>(
    `INSERT INTO interdispo_notification_logs (
       order_id, display_id, recipient_scope, event_type, channel,
       trigger_source, provider, recipient_phone, recipient_email, idempotency_key,
       status, attempt_count, max_attempts, payload_preview, triggered_by
     )
     VALUES ($1, $2, $3, $4, 'email', $5, 'resend', NULL, $6, $7, 'queued', 0, $8, $9::jsonb, $10)
     ON CONFLICT (idempotency_key) DO NOTHING
     RETURNING *`,
    [
      order.order_id,
      order.display_id,
      recipientScope,
      eventType,
      triggerSource,
      recipientEmail,
      idempotencyKey,
      EMAIL_MAX_ATTEMPTS,
      JSON.stringify(redactPreview(payloadPreview)),
      triggeredBy,
    ]
  )

  if ((insertRes.rowCount ?? insertRes.rows.length) === 0 || !insertRes.rows[0]) {
    return { inserted: false, log: null }
  }

  const log = mapNotificationLogRow(insertRes.rows[0])
  try {
    await enqueueEmailNotificationJob(
      {
        logId: log.id,
        orderId: order.order_id,
        displayId: order.display_id,
        eventType,
        recipientEmail,
        provider: "resend",
        sendInput: {
          sender: "transaction",
          toEmail: recipientEmail,
          subject: composed.subject,
          html: composed.html,
          text: composed.text,
          attachments: composed.attachments,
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
 * Enqueues a payment_paid email notification for any order (guest or registered customer).
 */
export async function enqueueOrderPaymentPaidEmail(
  orderId: string
): Promise<EnqueueNotificationResult> {
  const order = await loadOrderNotificationContext(orderId)
  if (!order) {
    return { enqueued: false, skipped: true, reason: "order_not_found" }
  }

  const recipientEmail = resolveOrderRecipientEmail(order)
  if (!recipientEmail) {
    return { enqueued: false, skipped: true, reason: "missing_recipient_email" }
  }

  const { items, grossAmount } = await loadOrderItemsAndGrossAmount(order)
  const trackingToken = signTrackingToken(order.display_id)
  const composed = buildPaymentPaidEmail({
    buyerName: resolveBuyerName(order),
    displayId: order.display_id,
    items,
    grossAmount,
    trackingToken,
  })

  const idempotencyKey = `notif:${order.order_id}:payment_paid:email`
  const { inserted, log } = await insertAndEnqueueEmailNotification({
    order,
    eventType: "payment_paid",
    recipientEmail,
    idempotencyKey,
    triggerSource: "webhook",
    triggeredBy: null,
    composed,
    payloadPreview: {
      subject: composed.subject,
      displayId: order.display_id,
      magicLinkUrl: composed.magicLinkUrl,
    },
  })

  if (!inserted || !log) {
    return { enqueued: false, skipped: true, reason: "duplicate_idempotency_key" }
  }

  return { enqueued: true, skipped: false, log }
}

/**
 * Enqueues a shipment_dispatched email notification with waybill and tracking magic link.
 */
export async function enqueueOrderShipmentDispatchedEmail(
  orderId: string,
  shipment: ShipmentEmailContext
): Promise<EnqueueNotificationResult> {
  if (!shipment.waybillId?.trim()) {
    return { enqueued: false, skipped: true, reason: "missing_waybill_id" }
  }

  const order = await loadOrderNotificationContext(orderId)
  if (!order) {
    return { enqueued: false, skipped: true, reason: "order_not_found" }
  }

  const recipientEmail = resolveOrderRecipientEmail(order)
  if (!recipientEmail) {
    return { enqueued: false, skipped: true, reason: "missing_recipient_email" }
  }

  const { items } = await loadOrderItemsAndGrossAmount(order)
  const trackingToken = signTrackingToken(order.display_id)
  const composed = buildShipmentDispatchedEmail({
    buyerName: resolveBuyerName(order),
    displayId: order.display_id,
    items,
    courierName: shipment.courierName,
    courierServiceName: shipment.courierServiceName,
    waybillId: shipment.waybillId,
    trackingToken,
  })

  const idempotencyKey = `notif:${order.order_id}:shipment_dispatched:email`
  const { inserted, log } = await insertAndEnqueueEmailNotification({
    order,
    eventType: "shipment_dispatched",
    recipientEmail,
    idempotencyKey,
    triggerSource: "webhook",
    triggeredBy: null,
    composed,
    payloadPreview: {
      subject: composed.subject,
      displayId: order.display_id,
      waybillId: shipment.waybillId,
      courierName: shipment.courierName,
      magicLinkUrl: composed.magicLinkUrl,
    },
  })

  if (!inserted || !log) {
    return { enqueued: false, skipped: true, reason: "duplicate_idempotency_key" }
  }

  return { enqueued: true, skipped: false, log }
}

/**
 * Manually re-enqueues an email notification from Admin with validation and 30s cooldown.
 */
export async function resendOrderEmailNotification(
  orderIdOrDisplayId: string,
  eventType: NotificationEventType,
  triggeredBy?: string | null
): Promise<ResendEmailNotificationResponse> {
  const order = await loadOrderNotificationContext(orderIdOrDisplayId)
  if (!order) {
    throw new NotificationOutboxError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
  }

  const recipientEmail = resolveOrderRecipientEmail(order)
  if (!recipientEmail) {
    throw new NotificationOutboxError(
      400,
      "MISSING_RECIPIENT_EMAIL",
      "Alamat email penerima tidak tersedia atau tidak valid."
    )
  }

  const pool = getPgPool()
  const cooldownRes = await pool.query<{ id: string }>(
    `SELECT id
     FROM interdispo_notification_logs
     WHERE order_id = $1
       AND channel = 'email'
       AND event_type = $2
       AND status IN ('queued', 'processing', 'retrying', 'sent')
       AND created_at > NOW() - ($3::text || ' seconds')::interval
     LIMIT 1`,
    [order.order_id, eventType, String(RESEND_COOLDOWN_SECONDS)]
  )

  if (cooldownRes.rows.length > 0) {
    throw new NotificationOutboxError(
      429,
      "RESEND_COOLDOWN_ACTIVE",
      `Harap tunggu ${RESEND_COOLDOWN_SECONDS} detik sebelum mengirim ulang email ini.`
    )
  }

  const { items, grossAmount } = await loadOrderItemsAndGrossAmount(order)
  const trackingToken = signTrackingToken(order.display_id)
  const idempotencyKey = `notif:${order.order_id}:${eventType}:email:resend:${crypto.randomUUID()}`

  let composed: ComposedEmailMessage
  let payloadPreview: Record<string, unknown>

  if (eventType === "payment_paid") {
    if (order.payment_status !== "settlement") {
      throw new NotificationOutboxError(
        400,
        "ORDER_NOT_SETTLED",
        "Email konfirmasi pembayaran hanya dapat dikirim untuk pesanan berstatus lunas."
      )
    }
    composed = buildPaymentPaidEmail({
      buyerName: resolveBuyerName(order),
      displayId: order.display_id,
      items,
      grossAmount,
      trackingToken,
    })
    payloadPreview = {
      subject: composed.subject,
      displayId: order.display_id,
      magicLinkUrl: composed.magicLinkUrl,
    }
  } else {
    const shipRes = await pool.query<{
      waybill_id: string | null
      courier_name: string
      courier_service_name: string
    }>(
      `SELECT waybill_id, courier_name, courier_service_name
       FROM interdispo_shipments
       WHERE order_id = $1 AND status <> 'cancelled' AND waybill_id IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [order.order_id]
    )
    const ship = shipRes.rows[0]
    if (!ship?.waybill_id) {
      throw new NotificationOutboxError(
        400,
        "WAYBILL_NOT_FOUND",
        "Nomor resi pengiriman belum tersedia untuk pesanan ini."
      )
    }
    composed = buildShipmentDispatchedEmail({
      buyerName: resolveBuyerName(order),
      displayId: order.display_id,
      items,
      courierName: ship.courier_name,
      courierServiceName: ship.courier_service_name,
      waybillId: ship.waybill_id,
      trackingToken,
    })
    payloadPreview = {
      subject: composed.subject,
      displayId: order.display_id,
      waybillId: ship.waybill_id,
      courierName: ship.courier_name,
      magicLinkUrl: composed.magicLinkUrl,
    }
  }

  const { log } = await insertAndEnqueueEmailNotification({
    order,
    eventType,
    recipientEmail,
    idempotencyKey,
    triggerSource: "admin_resend",
    triggeredBy: triggeredBy ?? null,
    composed,
    payloadPreview,
  })

  if (!log) {
    throw new NotificationOutboxError(
      500,
      "RESEND_ENQUEUE_FAILED",
      "Gagal mencatat antrean kirim ulang notifikasi email."
    )
  }

  return { ok: true, log }
}
