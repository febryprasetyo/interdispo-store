import { ORDER_ALERTS_MAX_KEPT, ORDER_ALERTS_OVERLAP_MS } from "./constants"
import type { OrderAlert, OrderAlertView } from "./types"

/** Cursor for the next poll: the last server time minus the overlap window. */
export function nextSince(serverTime: string, overlapMs = ORDER_ALERTS_OVERLAP_MS): string {
  const t = Date.parse(serverTime)
  if (!Number.isFinite(t)) return serverTime
  return new Date(t - overlapMs).toISOString()
}

/**
 * Splits a poll result into alerts not seen before (in server order, newest first) and records
 * their keys in `seen`.
 */
export function takeFreshAlerts(incoming: OrderAlert[], seen: Set<string>): OrderAlert[] {
  const fresh: OrderAlert[] = []
  for (const alert of incoming) {
    if (seen.has(alert.key)) continue
    seen.add(alert.key)
    fresh.push(alert)
  }
  return fresh
}

/** Drops the oldest keys once the set grows past `max` (Set keeps insertion order). */
export function trimSeen(seen: Set<string>, max: number): void {
  while (seen.size > max) {
    const first = seen.values().next().value
    if (first === undefined) return
    seen.delete(first)
  }
}

/** Puts fresh alerts on top of the list as unread and keeps at most `max` entries. */
export function mergeAlerts(
  existing: OrderAlertView[],
  fresh: OrderAlert[],
  now: number,
  max = ORDER_ALERTS_MAX_KEPT
): OrderAlertView[] {
  const added = fresh.map((a) => ({ ...a, read: false, received_at: now }))
  return [...added, ...existing].slice(0, max)
}

export function countUnread(alerts: OrderAlertView[]): number {
  return alerts.reduce((n, a) => (a.read ? n : n + 1), 0)
}

/** Window title with the unread count in front, e.g. "(2) Pesanan | Interdispo". */
export function titleWithCount(title: string, unread: number): string {
  const base = title.replace(/^\(\d+\)\s+/, "")
  return unread > 0 ? `(${unread}) ${base}` : base
}

/** Keys not yet rung by any tab, given the shared list of played keys. */
export function keysToRing(freshKeys: string[], played: string[]): string[] {
  const already = new Set(played)
  return freshKeys.filter((k) => !already.has(k))
}
