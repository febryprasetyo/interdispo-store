export type NotificationChannel = "email" | "whatsapp"

export type NotificationProviderName = "resend" | "mock" | "waha" | "meta"

export type NotificationLogStatus =
  | "queued"
  | "processing"
  | "sent"
  | "retrying"
  | "failed"
  | "skipped"

export type NotificationTriggerSource = "webhook" | "admin_resend" | "job"

export type NotificationRecipientScope = "guest" | "customer"

export type NotificationEventType = "payment_paid" | "shipment_dispatched" | "points_expiring"

export interface OrderNotificationLogRecord {
  id: string
  order_id: string
  display_id: string
  recipient_scope?: NotificationRecipientScope
  event_type: NotificationEventType | string
  channel: NotificationChannel
  trigger_source?: NotificationTriggerSource
  provider: NotificationProviderName
  recipient_phone?: string | null
  recipient_email?: string | null
  idempotency_key: string
  status: NotificationLogStatus
  attempt_count: number
  max_attempts?: number
  provider_message_id: string | null
  error_message: string | null
  payload_preview: Record<string, unknown> | null
  triggered_by?: string | null
  sent_at: string | null
  created_at: string
  updated_at: string
}

export interface OrderNotificationsResponse {
  order_id: string
  display_id?: string
  is_guest?: boolean
  payment_status?: string
  has_waybill?: boolean
  recipient_phone?: string | null
  recipient_email?: string | null
  notifications: OrderNotificationLogRecord[]
}

export interface ResendWaConfirmationResponse {
  ok: boolean
  log: OrderNotificationLogRecord
}

export interface ResendEmailNotificationRequest {
  event_type: NotificationEventType
}

export interface ResendEmailNotificationResponse {
  ok: boolean
  log: OrderNotificationLogRecord
}
