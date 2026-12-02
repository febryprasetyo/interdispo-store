import { getPaymentSettingsConfig } from "../cms/unification-store"
import { getPgPool } from "../db"
import {
  getPaymentGatewayProvider,
  mapMidtransStatus,
  processMidtransNotification,
  releaseReservationsAndCancelOrder,
} from "../providers/midtrans"
import { syncMedusaOrderPayment } from "./medusa-order-sync"

export interface ReleaseExpiredOrdersOptions {
  limit?: number
}

export interface ReleaseExpiredOrdersResult {
  checkedAttempts: number
  settledCount: number
  releasedCount: number
  errorCount: number
}

interface ExpiredAttemptRow {
  attempt_id: string
  order_id: string
  display_id: string
  midtrans_order_id: string
  gross_amount: string
}

interface ExpiredAwaitingOrderRow {
  order_id: string
  display_id: string
}

/**
 * Releases stock reservations and cancels orders whose payment window has expired.
 * Always verifies pending payment attempts against Midtrans Get Status API first
 * so late-arriving settlements are recovered instead of canceled.
 */
export async function releaseExpiredOrders(
  options: ReleaseExpiredOrdersOptions = {}
): Promise<ReleaseExpiredOrdersResult> {
  const limit = Math.max(1, Math.min(200, options.limit ?? 50))
  const pool = getPgPool()
  const paymentSettings = await getPaymentSettingsConfig()
  const provider = getPaymentGatewayProvider()

  let checkedAttempts = 0
  let settledCount = 0
  let releasedCount = 0
  let errorCount = 0

  const expiredAttemptsRes = await pool.query<ExpiredAttemptRow>(
    `SELECT
       a.id AS attempt_id,
       a.order_id,
       m.display_id,
       a.midtrans_order_id,
       a.gross_amount::text AS gross_amount
     FROM interdispo_payment_attempts a
     JOIN interdispo_order_meta m ON m.order_id = a.order_id
     JOIN "order" o ON o.id = a.order_id
     WHERE a.transaction_status = 'pending'
       AND a.expires_at < NOW()
       AND m.payment_status <> 'settlement'
       AND o.deleted_at IS NULL
       AND o.status <> 'canceled'
     ORDER BY a.expires_at ASC
     LIMIT $1`,
    [limit]
  )

  for (const row of expiredAttemptsRes.rows) {
    checkedAttempts += 1
    try {
      const statusRes = await provider.getStatus(row.midtrans_order_id)
      const mapped = mapMidtransStatus(statusRes.transaction_status, statusRes.fraud_status)

      const rawStatusCode =
        statusRes.raw_response && typeof statusRes.raw_response.status_code === "string"
          ? statusRes.raw_response.status_code
          : mapped === "settlement"
            ? "200"
            : "407"

      if (mapped === "settlement") {
        await processMidtransNotification({
          order_id: row.midtrans_order_id,
          status_code: rawStatusCode,
          transaction_status: statusRes.transaction_status,
          fraud_status: statusRes.fraud_status,
          transaction_id: statusRes.transaction_id ?? undefined,
          gross_amount: String(statusRes.gross_amount || row.gross_amount),
        })
        settledCount += 1
        continue
      }

      const terminalStatus =
        mapped === "expire" || mapped === "cancel" || mapped === "deny"
          ? statusRes.transaction_status
          : "expire"

      await processMidtransNotification({
        order_id: row.midtrans_order_id,
        status_code: rawStatusCode,
        transaction_status: terminalStatus,
        fraud_status: statusRes.fraud_status,
        transaction_id: statusRes.transaction_id ?? undefined,
        gross_amount: String(statusRes.gross_amount || row.gross_amount),
      })
      releasedCount += 1
    } catch (err) {
      errorCount += 1
      console.error(
        `[release-expired-orders] Failed checking Midtrans status for ${row.midtrans_order_id}:`,
        err instanceof Error ? err.message : String(err)
      )
    }
  }

  if (!paymentSettings.autoCancelOnExpiry) {
    return { checkedAttempts, settledCount, releasedCount, errorCount }
  }

  const awaitingRes = await pool.query<ExpiredAwaitingOrderRow>(
    `SELECT m.order_id, m.display_id
     FROM interdispo_order_meta m
     JOIN "order" o ON o.id = m.order_id
     WHERE m.payment_status = 'awaiting_method'
       AND m.expires_at IS NOT NULL
       AND m.expires_at < NOW()
       AND o.deleted_at IS NULL
       AND o.status <> 'canceled'
       AND NOT EXISTS (
         SELECT 1 FROM interdispo_payment_attempts a
         WHERE a.order_id = m.order_id AND a.transaction_status = 'pending'
       )
     ORDER BY m.expires_at ASC
     LIMIT $1`,
    [limit]
  )

  for (const row of awaitingRes.rows) {
    const client = await pool.connect()
    try {
      await client.query("BEGIN")
      const locked = await client.query<{ order_id: string }>(
        `SELECT order_id
         FROM interdispo_order_meta
         WHERE order_id = $1 AND payment_status = 'awaiting_method' AND expires_at < NOW()
         FOR UPDATE SKIP LOCKED`,
        [row.order_id]
      )
      if (locked.rows.length > 0) {
        await releaseReservationsAndCancelOrder(client, row.order_id, "expire")
        await syncMedusaOrderPayment(client, row.order_id, "expire", 0)
        releasedCount += 1
      }
      await client.query("COMMIT")
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {})
      errorCount += 1
      console.error(
        `[release-expired-orders] Failed releasing awaiting_method order ${row.display_id}:`,
        err instanceof Error ? err.message : String(err)
      )
    } finally {
      client.release()
    }
  }

  return { checkedAttempts, settledCount, releasedCount, errorCount }
}
