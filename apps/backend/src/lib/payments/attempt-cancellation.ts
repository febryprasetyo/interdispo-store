import { getPgPool } from "../db"
import {
  getPaymentGatewayProvider,
  mapMidtransStatus,
  processMidtransNotification,
} from "../providers/midtrans"
import { GuestOrderError } from "./guest-order-error"

const TERMINAL_UNPAID = new Set(["cancel", "expire", "deny"])

/**
 * Cancels every pending payment attempt of an order at the payment gateway (Midtrans
 * `POST /v2/{id}/cancel`) before the caller issues a new charge or cancels the order
 * (PRD FR-04 "Ganti Metode Pembayaran", FR-05 "Batalkan & Kembalikan ke Keranjang").
 *
 * Fail-safe: if the gateway refuses the cancel, the real status is fetched.
 * - settled/captured: the payment is recorded via the webhook processor and the caller
 *   gets 409 ORDER_ALREADY_PAID (never charge or cancel a paid order);
 * - already cancel/expire/deny: the attempt is marked locally and we continue;
 * - still pending or status unknown: 502 PAYMENT_CANCEL_FAILED, nothing new is charged.
 */
export async function cancelPendingAttemptsAtGateway(orderId: string): Promise<void> {
  const pool = getPgPool()
  const pending = await pool.query<{ id: string; midtrans_order_id: string }>(
    `SELECT id, midtrans_order_id
     FROM interdispo_payment_attempts
     WHERE order_id = $1 AND transaction_status = 'pending'
     ORDER BY attempt_no`,
    [orderId]
  )
  if (pending.rows.length === 0) {
    return
  }

  const provider = getPaymentGatewayProvider()
  for (const attempt of pending.rows) {
    let localStatus = "cancel"
    try {
      await provider.cancel(attempt.midtrans_order_id)
    } catch (cancelErr) {
      const status = await provider.getStatus(attempt.midtrans_order_id).catch(() => null)
      const mapped = status ? mapMidtransStatus(status.transaction_status, status.fraud_status) : null

      if (status && mapped === "settlement") {
        await processMidtransNotification({
          order_id: attempt.midtrans_order_id,
          status_code: "200",
          gross_amount: String(status.gross_amount),
          transaction_status: status.transaction_status,
          fraud_status: status.fraud_status,
          transaction_id: status.transaction_id ?? undefined,
        })
        throw new GuestOrderError(409, "ORDER_ALREADY_PAID", "Pesanan sudah lunas.")
      }
      if (!mapped || !TERMINAL_UNPAID.has(mapped)) {
        console.error(
          `[payments] cancel ${attempt.midtrans_order_id} failed; gateway status=${status?.transaction_status ?? "unknown"}:`,
          cancelErr
        )
        throw new GuestOrderError(
          502,
          "PAYMENT_CANCEL_FAILED",
          "Transaksi pembayaran sebelumnya belum bisa dibatalkan. Coba lagi beberapa saat lagi."
        )
      }
      localStatus = mapped
    }

    await pool.query(
      `UPDATE interdispo_payment_attempts
       SET transaction_status = $2, updated_at = NOW()
       WHERE id = $1 AND transaction_status = 'pending'`,
      [attempt.id, localStatus]
    )
  }
}
