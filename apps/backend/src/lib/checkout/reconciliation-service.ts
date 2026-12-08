import { getPgPool } from "../db"
import {
  getPaymentGatewayProvider,
  mapMidtransStatus,
  processMidtransNotification,
} from "../providers/midtrans"

export interface ReconcilePendingPaymentsOptions {
  limit?: number
  minAgeMinutes?: number
}

export interface ReconcilePendingPaymentsResult {
  checkedAttempts: number
  reconciledSettled: number
  reconciledTerminated: number
  stillPending: number
  errorCount: number
}

interface PendingAttemptRow {
  attempt_id: string
  order_id: string
  display_id: string
  midtrans_order_id: string
  gross_amount: string
}

/**
 * Verifies pending payment attempts older than `minAgeMinutes` directly against
 * Midtrans Get Status API so missed or delayed webhooks are reconciled automatically.
 */
export async function reconcilePendingPayments(
  options: ReconcilePendingPaymentsOptions = {}
): Promise<ReconcilePendingPaymentsResult> {
  const limit = Math.max(1, Math.min(200, options.limit ?? 50))
  const minAgeMinutes = Math.max(0, Math.min(1440, options.minAgeMinutes ?? 2))
  const pool = getPgPool()
  const provider = getPaymentGatewayProvider()

  let checkedAttempts = 0
  let reconciledSettled = 0
  let reconciledTerminated = 0
  let stillPending = 0
  let errorCount = 0

  const pendingRes = await pool.query<PendingAttemptRow>(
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
       AND a.created_at < NOW() - make_interval(mins => $1)
       AND o.deleted_at IS NULL
     ORDER BY a.created_at ASC
     LIMIT $2`,
    [minAgeMinutes, limit]
  )

  for (const row of pendingRes.rows) {
    checkedAttempts += 1
    try {
      const statusRes = await provider.getStatus(row.midtrans_order_id)
      const mapped = mapMidtransStatus(statusRes.transaction_status, statusRes.fraud_status)

      if (mapped === "pending") {
        stillPending += 1
        continue
      }

      const rawStatusCode =
        statusRes.raw_response && typeof statusRes.raw_response.status_code === "string"
          ? statusRes.raw_response.status_code
          : mapped === "settlement"
            ? "200"
            : "407"

      await processMidtransNotification({
        order_id: row.midtrans_order_id,
        status_code: rawStatusCode,
        transaction_status: statusRes.transaction_status,
        fraud_status: statusRes.fraud_status,
        transaction_id: statusRes.transaction_id ?? undefined,
        gross_amount: String(statusRes.gross_amount || row.gross_amount),
      })

      if (mapped === "settlement") {
        reconciledSettled += 1
      } else {
        reconciledTerminated += 1
      }
    } catch (err) {
      errorCount += 1
      console.error(
        `[reconcile-pending-payments] Failed reconciling ${row.midtrans_order_id}:`,
        err instanceof Error ? err.message : String(err)
      )
    }
  }

  return {
    checkedAttempts,
    reconciledSettled,
    reconciledTerminated,
    stillPending,
    errorCount,
  }
}
