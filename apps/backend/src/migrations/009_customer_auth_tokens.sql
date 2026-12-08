-- Token reset kata sandi pelanggan Interdispo Store (sekali pakai, TTL 30 menit)
CREATE TABLE IF NOT EXISTS interdispo_password_reset_tokens (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customer(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  requested_by TEXT NOT NULL DEFAULT 'customer',
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pwd_reset_customer_created
  ON interdispo_password_reset_tokens (customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pwd_reset_active
  ON interdispo_password_reset_tokens (expires_at)
  WHERE used_at IS NULL;
