import { getPgPool } from "../db"
import { syncMedusaOrderPayment } from "../checkout/medusa-order-sync"
import { releaseReservationsAndCancelOrder } from "../providers/midtrans"
import { cancelPendingAttemptsAtGateway } from "./attempt-cancellation"
import { GuestOrderError } from "./guest-order-error"
import { loadAuthorizedOrder } from "./guest-order-service"

export interface CancelGuestOrderResult {
  displayId: string
  status: "canceled"
  alreadyCanceled: boolean
}

/**
 * PRD FR-05 "Batalkan & Kembalikan ke Keranjang": cancels the active Midtrans transaction
 * first, then releases the stock reservation and cancels the order, so the buyer can edit
 * the cart and check out again without stock staying locked until expiry.
 * Idempotent: cancelling an already-cancelled order succeeds with alreadyCanceled=true.
 */
export async function cancelGuestOrder(params: {
  displayId: string
  token?: string
  customerId?: string
}): Promise<CancelGuestOrderResult> {
  const orderRow = await loadAuthorizedOrder(params.displayId, params.token, params.customerId)
  if (orderRow.order_status === "canceled") {
    return { displayId: orderRow.display_id, status: "canceled", alreadyCanceled: true }
  }
  if (orderRow.payment_status === "settlement") {
    throw new GuestOrderError(409, "ORDER_ALREADY_PAID", "Pesanan sudah lunas dan tidak dapat dibatalkan di sini.")
  }

  await cancelPendingAttemptsAtGateway(orderRow.order_id)

  const client = await getPgPool().connect()
  try {
    await client.query("BEGIN")
    const metaRes = await client.query<{ payment_status: string }>(
      `SELECT payment_status FROM interdispo_order_meta WHERE order_id = $1 FOR UPDATE`,
      [orderRow.order_id]
    )
    // A settlement webhook may have landed between the checks above and this lock.
    if (metaRes.rows[0]?.payment_status === "settlement") {
      throw new GuestOrderError(409, "ORDER_ALREADY_PAID", "Pesanan sudah lunas dan tidak dapat dibatalkan di sini.")
    }
    await releaseReservationsAndCancelOrder(client, orderRow.order_id, "cancel")
    const grossAmount = Number(orderRow.order_metadata?.gross_amount ?? 0) || 0
    await syncMedusaOrderPayment(client, orderRow.order_id, "cancel", grossAmount)
    await client.query("COMMIT")
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }

  return { displayId: orderRow.display_id, status: "canceled", alreadyCanceled: false }
}
