import { getPgPool } from "../db"
import { GuestOrderError } from "./guest-order-error"
import { PAYMENT_IN_PROGRESS_MESSAGE } from "./payment-attempt-conflict"
import { safeError } from "../safe-error"

/** Longer than a Midtrans cancel + charge round trip; a crashed request frees the order after this. */
export const CHARGE_LEASE_SECONDS = 45

let warnedMissingColumn = false

/**
 * Runs `fn` while holding the order's charge lease (migration 012). A concurrent charge for the same
 * order gets 409 PAYMENT_IN_PROGRESS immediately instead of racing on attempt_no and cancelling
 * this request's attempt. If migration 012 has not been applied yet, it logs once and runs unguarded
 * (the one-pending index from migration 010 still backs it up) rather than breaking payments.
 */
export async function withChargeLease<T>(orderId: string, fn: () => Promise<T>): Promise<T> {
  const pool = getPgPool()
  let leased = false
  try {
    const res = await pool.query(
      `UPDATE interdispo_order_meta
       SET charge_lease_until = NOW() + make_interval(secs => $2)
       WHERE order_id = $1 AND (charge_lease_until IS NULL OR charge_lease_until < NOW())
       RETURNING order_id`,
      [orderId, CHARGE_LEASE_SECONDS]
    )
    if (res.rows.length === 0) {
      throw new GuestOrderError(409, "PAYMENT_IN_PROGRESS", PAYMENT_IN_PROGRESS_MESSAGE)
    }
    leased = true
  } catch (err) {
    if ((err as { code?: string })?.code !== "42703") throw err
    if (!warnedMissingColumn) {
      warnedMissingColumn = true
      console.warn("[payments] charge_lease_until missing; apply migration 012_order_meta_charge_lease.sql")
    }
  }

  try {
    return await fn()
  } finally {
    if (leased) {
      await pool
        .query(`UPDATE interdispo_order_meta SET charge_lease_until = NULL WHERE order_id = $1`, [orderId])
        .catch((err) => console.error(`[payments] failed to release charge lease for ${orderId}:`, safeError(err)))
    }
  }
}
