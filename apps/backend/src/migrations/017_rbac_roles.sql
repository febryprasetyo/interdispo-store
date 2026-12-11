-- Role kustom & perubahan hak akses role bawaan (Admin CS, Staf Gudang).
-- Super Admin tidak pernah disimpan di sini (selalu akses penuh, dikunci di kode).
CREATE TABLE IF NOT EXISTS interdispo_rbac_roles (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NULL,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NULL
);
