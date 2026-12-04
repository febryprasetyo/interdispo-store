-- Add email recipient support to interdispo_notification_logs
ALTER TABLE interdispo_notification_logs
  ADD COLUMN IF NOT EXISTS recipient_email VARCHAR(255);

ALTER TABLE interdispo_notification_logs
  ALTER COLUMN recipient_phone DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notification_logs_channel_event
  ON interdispo_notification_logs (order_id, channel, event_type, created_at DESC);
