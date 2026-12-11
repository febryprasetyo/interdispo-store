-- Token aktivasi / reset kata sandi akun staf Admin (sekali pakai, disimpan sebagai hash SHA-256)
CREATE TABLE IF NOT EXISTS interdispo_admin_account_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  purpose TEXT NOT NULL DEFAULT 'activation',
  created_by TEXT NULL,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_account_tokens_user
  ON interdispo_admin_account_tokens (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_account_tokens_active
  ON interdispo_admin_account_tokens (expires_at)
  WHERE used_at IS NULL;

-- Jenis kejadian audit (perubahan hak akses vs. siklus hidup akun staf)
ALTER TABLE interdispo_rbac_audit_log
  ADD COLUMN IF NOT EXISTS event_type TEXT NOT NULL DEFAULT 'access_change';
