/**
 * Payment attempt state machine for Midtrans notifications (Zero Duplicate Payment).
 *
 *   pending ──> settlement ──> refunded
 *      │            ▲
 *      ├──> cancel ─┤   (late settlement of an attempt we already cancelled/expired is
 *      ├──> expire ─┤    still recorded: the buyer's money arrived and must not be lost)
 *      └──> deny ───┘
 *
 * Rules:
 * - Nothing ever moves back to `pending` (late/stale pending notifications are ignored).
 * - `settlement` only moves to `refunded`; a stray cancel/expire/deny for a paid attempt is
 *   ignored so it can never release stock or cancel a paid order.
 * - `refunded` is final.
 * - Unpaid terminal states (cancel/expire/deny) only move to `settlement`.
 * - Same-state notifications are no-ops, except `pending -> pending` (refreshes transaction
 *   details) and a `settlement` whose `settled_at` was never recorded.
 */
export type AttemptState = "pending" | "settlement" | "cancel" | "expire" | "deny" | "refunded"

const UNPAID_TERMINAL = new Set<string>(["cancel", "expire", "deny"])

export function shouldApplyTransition(
  current: string,
  next: string,
  settledAt: string | Date | null
): boolean {
  if (current === next) {
    return next === "pending" || (next === "settlement" && settledAt === null)
  }
  if (next === "pending") return false
  if (current === "pending") return true
  if (current === "settlement") return next === "refunded"
  if (current === "refunded") return false
  if (UNPAID_TERMINAL.has(current)) return next === "settlement"
  return false
}
