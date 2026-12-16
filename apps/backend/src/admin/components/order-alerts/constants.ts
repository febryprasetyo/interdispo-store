export const ORDER_ALERTS_ENDPOINT = "/admin/interdispo/order-alerts"

/** How often an open admin tab asks for new orders. */
export const ORDER_ALERTS_POLL_MS = 10_000
/** Back-off after a failed poll (network down, server restart). */
export const ORDER_ALERTS_ERROR_POLL_MS = 30_000
/**
 * Each poll re-reads this much before the last server cursor, so an order committed a moment after
 * the previous query (payment webhook still in its transaction) is never skipped. Seen keys dedupe it.
 */
export const ORDER_ALERTS_OVERLAP_MS = 2 * 60 * 1000
export const ORDER_ALERTS_MAX_KEPT = 20
export const ORDER_ALERTS_MAX_SEEN = 500
export const ORDER_ALERTS_TOAST_MS = 10_000

export const STORAGE_SOUND_ENABLED = "interdispo.orderAlerts.sound"
/** Shared between tabs so several open admin tabs ring only once per order. */
export const STORAGE_PLAYED_KEYS = "interdispo.orderAlerts.played"
export const STORAGE_PLAYED_MAX = 200

export const ORDER_ALERT_KIND_LABEL: Record<string, string> = {
  new_order: "Pesanan baru",
  paid: "Pembayaran diterima",
}
