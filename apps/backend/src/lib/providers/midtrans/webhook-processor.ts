import type { PaymentAttemptStatus, PaymentInstruction } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { PoolClient } from "pg"
import { getPaymentSettingsConfig } from "../../cms/unification-store"
import { getPgPool } from "../../db"
import { syncMedusaOrderPayment } from "../../checkout/medusa-order-sync"
import { shouldApplyTransition } from "./payment-state-machine"
import { enqueueOrderPaymentPaidEmail } from "../../notifications/email-outbox-service"
import type { MidtransNotificationResult, MidtransWebhookBody } from "./types"
import { safeError } from "../../safe-error"
import { ORDER_CANCELED_REASON, applyPaymentRefund, ensureEarnForOrder, reverseRedeemInTx } from "../../loyalty"

interface AttemptRow {
  id: string
  order_id: string
  display_id: string
  midtrans_order_id: string
  transaction_status: PaymentAttemptStatus
  instructions: PaymentInstruction
  settled_at: string | Date | null
  gross_amount?: string | number | null
}

/** Maps Midtrans Core API transaction_status + fraud_status to internal PaymentAttemptStatus. */
export function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string
): PaymentAttemptStatus {
  const tx = transactionStatus.trim().toLowerCase()
  const fraud = (fraudStatus ?? "").trim().toLowerCase()
  if (tx === "settlement") return "settlement"
  if (tx === "capture") {
    if (fraud === "challenge") return "pending"
    if (fraud === "deny") return "deny"
    return "settlement"
  }
  if (tx === "expire") return "expire"
  if (tx === "cancel") return "cancel"
  if (tx === "deny") return "deny"
  if (tx === "refund" || tx === "partial_refund") return "refunded"
  return "pending"
}

/** True when the attempt has a known amount and the webhook reports a different (rounded) amount. */
export function isGrossAmountMismatch(
  expected: string | number | null | undefined,
  received: string | number | null | undefined
): boolean {
  if (expected === null || expected === undefined || expected === "") return false
  const expectedNum = Math.round(Number(expected))
  const receivedNum = Math.round(Number(received))
  if (!Number.isFinite(expectedNum)) return false
  return !Number.isFinite(receivedNum) || expectedNum !== receivedNum
}

async function commitReservationsAndSoldCount(client: PoolClient, orderId: string): Promise<void> {
  const lineItemsRes = await client.query<{
    line_item_id: string
    product_id: string | null
    quantity: string
  }>(
    `SELECT oi.item_id AS line_item_id, oli.product_id, oi.quantity::text AS quantity
     FROM order_item oi
     JOIN order_line_item oli ON oli.id = oi.item_id
     WHERE oi.order_id = $1 AND oi.deleted_at IS NULL AND oli.deleted_at IS NULL`,
    [orderId]
  )

  const lineItemIds = lineItemsRes.rows.map((r) => r.line_item_id)
  if (lineItemIds.length > 0) {
    const resItems = await client.query<{
      id: string
      inventory_item_id: string
      location_id: string
      quantity: string
    }>(
      `SELECT id, inventory_item_id, location_id, quantity::text AS quantity
       FROM reservation_item
       WHERE line_item_id = ANY($1::text[]) AND deleted_at IS NULL
       FOR UPDATE`,
      [lineItemIds]
    )

    for (const r of resItems.rows) {
      const qty = Math.max(0, Math.round(Number(r.quantity)))
      if (qty > 0) {
        await client.query(
          `UPDATE inventory_level
           SET stocked_quantity = GREATEST(0, stocked_quantity - $1),
               reserved_quantity = GREATEST(0, reserved_quantity - $1),
               updated_at = NOW()
           WHERE inventory_item_id = $2 AND location_id = $3 AND deleted_at IS NULL`,
          [qty, r.inventory_item_id, r.location_id]
        )
      }
      await client.query(
        `UPDATE reservation_item SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1`,
        [r.id]
      )
    }
  }

  for (const item of lineItemsRes.rows) {
    const qty = Math.max(0, Math.round(Number(item.quantity)))
    if (item.product_id && qty > 0) {
      await client.query(
        `UPDATE product
         SET metadata = jsonb_set(
           COALESCE(metadata, '{}'::jsonb),
           '{sold_count}',
           to_jsonb(COALESCE((metadata->>'sold_count')::int, 0) + $1)
         ),
         updated_at = NOW()
         WHERE id = $2 AND deleted_at IS NULL`,
        [qty, item.product_id]
      )
    }
  }
}

export async function releaseReservationsAndCancelOrder(
  client: PoolClient,
  orderId: string,
  metaStatus: PaymentAttemptStatus
): Promise<void> {
  await client.query(
    `UPDATE interdispo_order_meta
     SET payment_status = $2, updated_at = NOW()
     WHERE order_id = $1 AND payment_status <> 'settlement'`,
    [orderId, metaStatus]
  )

  const lineItemsRes = await client.query<{ line_item_id: string }>(
    `SELECT item_id AS line_item_id FROM order_item WHERE order_id = $1 AND deleted_at IS NULL`,
    [orderId]
  )
  const lineItemIds = lineItemsRes.rows.map((r) => r.line_item_id)
  if (lineItemIds.length > 0) {
    const resItems = await client.query<{
      id: string
      inventory_item_id: string
      location_id: string
      quantity: string
    }>(
      `SELECT id, inventory_item_id, location_id, quantity::text AS quantity
       FROM reservation_item
       WHERE line_item_id = ANY($1::text[]) AND deleted_at IS NULL
       FOR UPDATE`,
      [lineItemIds]
    )

    for (const r of resItems.rows) {
      const qty = Math.max(0, Math.round(Number(r.quantity)))
      if (qty > 0) {
        await client.query(
          `UPDATE inventory_level
           SET reserved_quantity = GREATEST(0, reserved_quantity - $1),
               updated_at = NOW()
           WHERE inventory_item_id = $2 AND location_id = $3 AND deleted_at IS NULL`,
          [qty, r.inventory_item_id, r.location_id]
        )
      }
      await client.query(
        `UPDATE reservation_item SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1`,
        [r.id]
      )
    }
  }

  await client.query(
    `UPDATE "order"
     SET status = 'canceled', canceled_at = COALESCE(canceled_at, NOW()), updated_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL AND status <> 'canceled'`,
    [orderId]
  )

  // Poin Dispo: points used on an order that never got paid go back, in the same transaction.
  await reverseRedeemInTx(client, orderId, ORDER_CANCELED_REASON, null)
}

/**
 * Idempotent Midtrans notification processor shared by live webhooks and mock simulator.
 */
export async function processMidtransNotification(
  body: MidtransWebhookBody
): Promise<MidtransNotificationResult> {
  const nextStatus = mapMidtransStatus(body.transaction_status, body.fraud_status)
  const paymentSettings = await getPaymentSettingsConfig()
  const client = await getPgPool().connect()

  try {
    await client.query("BEGIN")

    const attemptRes = await client.query<AttemptRow>(
      `SELECT id, order_id, display_id, midtrans_order_id, transaction_status, instructions, settled_at,
              gross_amount::text AS gross_amount
       FROM interdispo_payment_attempts
       WHERE midtrans_order_id = $1
       FOR UPDATE`,
      [body.order_id]
    )
    const attempt = attemptRes.rows[0]
    if (!attempt) {
      await client.query("ROLLBACK")
      return { ok: false, notFound: true, status: "not_found" }
    }

    // Defense in depth: a settlement must carry the exact amount we charged for this attempt.
    if (nextStatus === "settlement" && isGrossAmountMismatch(attempt.gross_amount, body.gross_amount)) {
      console.error(
        "[midtrans-webhook] GROSS_AMOUNT_MISMATCH",
        JSON.stringify({
          midtransOrderId: attempt.midtrans_order_id,
          expected: Number(attempt.gross_amount),
          received: body.gross_amount,
        })
      )
      await client.query("ROLLBACK")
      return {
        ok: true,
        idempotent: true,
        status: attempt.transaction_status,
        orderId: attempt.order_id,
        displayId: attempt.display_id,
        midtransOrderId: attempt.midtrans_order_id,
        instruction: attempt.instructions,
      }
    }

    // Duplicate, stale (e.g. late 'pending' after Ganti Metode) or invalid (e.g. 'expire' for a
    // paid attempt) notifications are acknowledged without side effects. See payment-state-machine.ts.
    if (!shouldApplyTransition(attempt.transaction_status, nextStatus, attempt.settled_at)) {
      if (attempt.transaction_status !== nextStatus && nextStatus !== "pending") {
        console.warn(
          `[midtrans-webhook] ignored invalid transition ${attempt.transaction_status} -> ${nextStatus} for ${attempt.midtrans_order_id}`
        )
      }
      await client.query("COMMIT")
      return {
        ok: true,
        idempotent: true,
        status: attempt.transaction_status,
        orderId: attempt.order_id,
        displayId: attempt.display_id,
        midtransOrderId: attempt.midtrans_order_id,
        instruction: attempt.instructions,
      }
    }

    await client.query(
      `UPDATE interdispo_payment_attempts
       SET transaction_status = $2,
           transaction_id = COALESCE($3, transaction_id),
           settled_at = CASE WHEN $2 = 'settlement' THEN COALESCE(settled_at, NOW()) ELSE settled_at END,
           raw_response = COALESCE(raw_response, '{}'::jsonb) || $4::jsonb,
           updated_at = NOW()
       WHERE id = $1`,
      [
        attempt.id,
        nextStatus,
        body.transaction_id ?? null,
        JSON.stringify({ last_notification: body }),
      ]
    )

    let shouldNotifyGuestSettlement = false

    if (nextStatus === "settlement") {
      const metaRes = await client.query<{ payment_status: string; order_status?: string }>(
        `SELECT m.payment_status, o.status AS order_status
         FROM interdispo_order_meta m
         JOIN "order" o ON o.id = m.order_id
         WHERE m.order_id = $1
         FOR UPDATE`,
        [attempt.order_id]
      )
      const prevMetaStatus = metaRes.rows[0]?.payment_status
      const orderStatus = metaRes.rows[0]?.order_status
      if (prevMetaStatus !== "settlement") {
        const paidAtIso = new Date().toISOString()
        await client.query(
          `UPDATE interdispo_order_meta
           SET payment_status = 'settlement', updated_at = NOW()
           WHERE order_id = $1`,
          [attempt.order_id]
        )

        if (orderStatus === "canceled") {
          // Order already expired/canceled and stock was released: never force-deduct stock
          // (oversell risk). Record the settlement and flag the order for manual refund/review.
          await client.query(
            `UPDATE "order"
             SET metadata = COALESCE(metadata, '{}'::jsonb) || $2::jsonb,
                 updated_at = NOW()
             WHERE id = $1 AND deleted_at IS NULL`,
            [
              attempt.order_id,
              JSON.stringify({
                paid_at: paidAtIso,
                late_settlement_needs_refund: true,
                late_settlement_at: paidAtIso,
                late_settlement_midtrans_order_id: attempt.midtrans_order_id,
              }),
            ]
          )
          console.error(
            "[midtrans-webhook] LATE_SETTLEMENT_NEEDS_REFUND",
            JSON.stringify({
              orderId: attempt.order_id,
              displayId: attempt.display_id,
              midtransOrderId: attempt.midtrans_order_id,
              grossAmount: Number(body.gross_amount) || 0,
            })
          )
        } else {
          shouldNotifyGuestSettlement = true
          await client.query(
            `UPDATE "order"
             SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{paid_at}', to_jsonb($2::text)),
                 updated_at = NOW()
             WHERE id = $1 AND deleted_at IS NULL`,
            [attempt.order_id, paidAtIso]
          )
          await commitReservationsAndSoldCount(client, attempt.order_id)
          await syncMedusaOrderPayment(client, attempt.order_id, "settlement", Number(body.gross_amount) || 0)
        }
      }
    } else if (nextStatus === "expire" || nextStatus === "cancel" || nextStatus === "deny") {
      const otherPending = await client.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt
         FROM interdispo_payment_attempts
         WHERE order_id = $1 AND id <> $2 AND transaction_status = 'pending'`,
        [attempt.order_id, attempt.id]
      )
      const hasActiveAttempt = Number(otherPending.rows[0]?.cnt ?? "0") > 0
      const shouldCancelOrder =
        !hasActiveAttempt &&
        (paymentSettings.autoCancelOnExpiry || nextStatus === "cancel" || nextStatus === "deny")

      if (shouldCancelOrder) {
        await releaseReservationsAndCancelOrder(client, attempt.order_id, nextStatus)
        await syncMedusaOrderPayment(client, attempt.order_id, nextStatus, Number(body.gross_amount) || 0)
      }
    }

    await client.query("COMMIT")

    if (shouldNotifyGuestSettlement) {
      await enqueueOrderPaymentPaidEmail(attempt.order_id).catch((err) => {
        console.error("[midtrans-webhook] Failed to enqueue payment_paid email:", safeError(err))
      })
      // Poin Dispo: best effort after the payment commit; the points-maintenance job retries.
      await ensureEarnForOrder(attempt.order_id).catch((err) => {
        console.error("[midtrans-webhook] Failed to record pending points:", safeError(err))
      })
    } else if (nextStatus === "refunded") {
      await applyPaymentRefund(attempt.order_id).catch((err) => {
        console.error("[midtrans-webhook] Failed to reverse points for refund:", safeError(err))
      })
    }

    return {
      ok: true,
      idempotent: false,
      status: nextStatus,
      orderId: attempt.order_id,
      displayId: attempt.display_id,
      midtransOrderId: attempt.midtrans_order_id,
      instruction: attempt.instructions,
    }
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }
}
