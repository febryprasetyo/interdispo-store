-- UU PDP: record of every customer erasure (anonymisation) request carried out.
-- Holds no personal data of the subject: only the customer id, who did it, why,
-- and how many rows were anonymised.
CREATE TABLE IF NOT EXISTS interdispo_privacy_erasure_log (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  reason TEXT NOT NULL,
  counts JSONB NOT NULL,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_privacy_erasure_customer
  ON interdispo_privacy_erasure_log (customer_id);
