-- WhatsApp & multi-channel notification outbox logs with idempotency guard
CREATE TABLE IF NOT EXISTS interdispo_notification_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_id VARCHAR(64) NOT NULL,
  display_id VARCHAR(32) NOT NULL,
  recipient_scope VARCHAR(24) NOT NULL DEFAULT 'guest',
  event_type VARCHAR(64) NOT NULL DEFAULT 'payment_paid',
  channel VARCHAR(24) NOT NULL DEFAULT 'whatsapp',
  trigger_source VARCHAR(24) NOT NULL DEFAULT 'webhook',
  provider VARCHAR(24) NOT NULL,
  recipient_phone VARCHAR(32) NOT NULL,
  idempotency_key VARCHAR(160) NOT NULL UNIQUE,
  status VARCHAR(24) NOT NULL DEFAULT 'queued',
  attempt_count SMALLINT NOT NULL DEFAULT 0,
  max_attempts SMALLINT NOT NULL DEFAULT 5,
  provider_message_id VARCHAR(160),
  error_message TEXT,
  payload_preview JSONB NOT NULL DEFAULT '{}'::jsonb,
  provider_response JSONB,
  triggered_by TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notification_logs_order_id
  ON interdispo_notification_logs (order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notification_logs_status
  ON interdispo_notification_logs (status, updated_at);
