-- 012: per-order lease so only one "charge / Ganti Metode" request runs at a time.
-- Found by tests/concurrency: parallel charges for one order computed the same attempt_no
-- (raw 23505 -> HTTP 500) and could cancel each other's attempt, leaving no pending payment.
-- The lease is a timestamp, not a held DB lock, because the charge calls Midtrans over HTTP.
-- Idempotent: safe to re-run (run-migrations.ts re-applies every file).

ALTER TABLE interdispo_order_meta
  ADD COLUMN IF NOT EXISTS charge_lease_until TIMESTAMPTZ;

COMMENT ON COLUMN interdispo_order_meta.charge_lease_until IS
  'Set while a payment charge for this order is in flight; expires on its own if the process dies.';
