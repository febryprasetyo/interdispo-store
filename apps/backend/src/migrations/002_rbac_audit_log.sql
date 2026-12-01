CREATE TABLE IF NOT EXISTS interdispo_rbac_audit_log (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  target_email TEXT NOT NULL,
  previous_access JSONB,
  next_access JSONB NOT NULL,
  reason TEXT NOT NULL,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rbac_audit_target_created
  ON interdispo_rbac_audit_log (target_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_rbac_audit_created
  ON interdispo_rbac_audit_log (created_at DESC);
