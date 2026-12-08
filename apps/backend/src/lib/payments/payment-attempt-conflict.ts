/** Partial unique index from migrations/010_payment_attempts_one_pending.sql. */
export const ONE_PENDING_INDEX = "idx_interdispo_payment_attempts_one_pending_per_order"

export const PAYMENT_IN_PROGRESS_MESSAGE =
  "Pembayaran lain untuk pesanan ini sedang diproses. Muat ulang halaman lalu coba lagi."

/**
 * True when an INSERT/UPDATE on interdispo_payment_attempts was rejected because the order
 * already has a pending attempt (e.g. two concurrent "Ganti Metode Pembayaran" requests).
 */
export function isOnePendingConflict(err: unknown): boolean {
  if (!err || typeof err !== "object") {
    return false
  }
  const pgErr = err as { code?: unknown; constraint?: unknown }
  return pgErr.code === "23505" && pgErr.constraint === ONE_PENDING_INDEX
}

/** UNIQUE (midtrans_order_id) from migration 005: two charges computed the same attempt number. */
export function isAttemptNumberConflict(err: unknown): boolean {
  if (!err || typeof err !== "object") return false
  const pgErr = err as { code?: unknown; constraint?: unknown }
  return pgErr.code === "23505" && typeof pgErr.constraint === "string" && pgErr.constraint.includes("midtrans_order_id")
}
