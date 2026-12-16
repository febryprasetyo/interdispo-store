export type OrderAlertKind = "new_order" | "paid"

/** One alert as returned by GET /admin/interdispo/order-alerts. */
export interface OrderAlert {
  key: string
  kind: OrderAlertKind
  order_id: string
  display_id: string
  amount: number | null
  occurred_at: string
}

export interface OrderAlertsResponse {
  server_time: string
  alerts: OrderAlert[]
}

export interface OrderAlertView extends OrderAlert {
  read: boolean
  received_at: number
}

export interface OrderAlertState {
  alerts: OrderAlertView[]
  unread: number
  /** Alerts that arrived in the most recent poll, shown as toasts. */
  toasts: OrderAlertView[]
  soundEnabled: boolean
  /** False until the browser lets us play audio (needs one click/keypress on the page). */
  audioReady: boolean
  /** True when the account has neither module.orders nor module.shipping. */
  forbidden: boolean
}
