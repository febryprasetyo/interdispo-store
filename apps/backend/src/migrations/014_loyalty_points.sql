-- Poin Dispo: append-style points ledger plus a per-customer balance row that is
-- recomputed from the ledger inside the same transaction as every ledger change.
-- See docs/superpowers/specs/2026-12-08-loyalty-points-sdd.md.

CREATE TABLE IF NOT EXISTS interdispo_points_account (
  customer_id TEXT PRIMARY KEY,
  active_balance INTEGER NOT NULL DEFAULT 0,
  pending_balance INTEGER NOT NULL DEFAULT 0 CHECK (pending_balance >= 0),
  lifetime_earned INTEGER NOT NULL DEFAULT 0,
  lifetime_redeemed INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS interdispo_points_ledger (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  order_id TEXT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN
    ('earn', 'redeem', 'redeem_reversal', 'clawback', 'expire', 'adjust', 'opening')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'active', 'void')),
  points INTEGER NOT NULL CHECK (points <> 0),
  remaining INTEGER NULL CHECK (remaining IS NULL OR remaining >= 0),
  basis_amount BIGINT NULL,
  reason TEXT NULL,
  created_by TEXT NULL,
  activates_at TIMESTAMPTZ NULL,
  expires_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One earn and one redeem per order: webhook and job replays are no-ops.
-- (An early sandbox build also covered redeem_reversal here; partial returns need several.)
DROP INDEX IF EXISTS uq_points_ledger_order_entry;
CREATE UNIQUE INDEX IF NOT EXISTS uq_points_ledger_order_earn_redeem
  ON interdispo_points_ledger (order_id, entry_type)
  WHERE order_id IS NOT NULL AND entry_type IN ('earn', 'redeem');

-- One points return per (order, cause): 'order_canceled', 'payment_refund', 'return:<claim_id>'.
CREATE UNIQUE INDEX IF NOT EXISTS uq_points_ledger_reversal_reason
  ON interdispo_points_ledger (order_id, reason)
  WHERE entry_type = 'redeem_reversal';

-- One clawback per (order, cause), e.g. reason 'return:<claim_id>' or 'payment_refund'.
CREATE UNIQUE INDEX IF NOT EXISTS uq_points_ledger_clawback_reason
  ON interdispo_points_ledger (order_id, reason)
  WHERE entry_type = 'clawback';

CREATE INDEX IF NOT EXISTS idx_points_ledger_customer
  ON interdispo_points_ledger (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_points_ledger_pending
  ON interdispo_points_ledger (order_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_points_ledger_expiry
  ON interdispo_points_ledger (expires_at) WHERE remaining > 0;

-- Phase 2 (redeem at checkout) stores the points used per order next to the payment status.
ALTER TABLE interdispo_order_meta
  ADD COLUMN IF NOT EXISTS points_redeemed INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS points_discount_amount BIGINT NOT NULL DEFAULT 0;
