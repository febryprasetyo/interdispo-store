-- Migration: 001_safety_constraints.sql
-- Interdispo Store — BMHP High-Concurrency B2C E-Commerce Platform
-- 1. Hard constraint anti-oversell pada tabel inventory_level
-- 2. Tabel app_idempotency_keys (anti-double-order)
-- 3. Tabel app_payment_attempts (Midtrans Core API 2-State deterministik)
-- 4. Tabel app_payment_webhook_events (deduplikasi webhook Midtrans & Biteship)
-- 5. Tabel app_guest_payment_tokens (HMAC SHA-256 token)

-- 1. Hard constraint anti-oversell pada inventory_level
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_inventory_no_oversell'
  ) THEN
    ALTER TABLE inventory_level
      ADD CONSTRAINT chk_inventory_no_oversell
      CHECK (
        stocked_quantity >= 0
        AND reserved_quantity >= 0
        AND stocked_quantity >= reserved_quantity
      );
  END IF;
END $$;

-- 2. Tabel app_idempotency_keys
CREATE TABLE IF NOT EXISTS app_idempotency_keys (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key   VARCHAR(128) NOT NULL UNIQUE,
  scope             VARCHAR(64)  NOT NULL, -- 'checkout_complete' | 'payment_charge'
  request_hash      CHAR(64)     NOT NULL, -- SHA-256 payload fingerprint
  response_status   SMALLINT,
  response_body     JSONB,
  order_id          VARCHAR(64),
  locked_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  completed_at      TIMESTAMPTZ,
  expires_at        TIMESTAMPTZ  NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_idempotency_expires_at ON app_idempotency_keys (expires_at);

-- 3. Tabel app_payment_attempts
CREATE TABLE IF NOT EXISTS app_payment_attempts (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id            VARCHAR(64)  NOT NULL,
  attempt_no          SMALLINT     NOT NULL DEFAULT 1,
  midtrans_order_id   VARCHAR(100) NOT NULL UNIQUE, -- Deterministik: IDP-20261126-8842-A1
  payment_channel     VARCHAR(32)  NOT NULL,        -- 'qris' | 'va_bca' | 'va_mandiri' | 'va_bni' | 'va_bri' | 'va_permata' | 'gopay' | 'shopeepay' | 'cc'
  instruction_payload JSONB        NOT NULL,        -- { va_number, biller_code, bill_key, qr_code_url, qr_string, deeplink_url, redirect_url }
  gross_amount        BIGINT       NOT NULL CHECK (gross_amount > 0),
  status              VARCHAR(32)  NOT NULL DEFAULT 'pending',
  expires_at          TIMESTAMPTZ  NOT NULL,
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (order_id, attempt_no)
);

-- Jamin maksimal 1 attempt status 'pending' aktif per order internal
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_attempts_one_pending_per_order
  ON app_payment_attempts (order_id)
  WHERE status = 'pending';

-- 4. Tabel app_payment_webhook_events
CREATE TABLE IF NOT EXISTS app_payment_webhook_events (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider            VARCHAR(32)  NOT NULL,        -- 'midtrans' | 'biteship'
  external_event_id   VARCHAR(128) NOT NULL,        -- Midtrans transaction_id / Biteship event_id
  event_status        VARCHAR(64)  NOT NULL,        -- 'settlement' | 'expire' | 'cancel' | etc.
  midtrans_order_id   VARCHAR(100),
  payload             JSONB        NOT NULL,
  received_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  processed_at        TIMESTAMPTZ,
  UNIQUE (provider, external_event_id, event_status)
);

-- 5. Tabel app_guest_payment_tokens
CREATE TABLE IF NOT EXISTS app_guest_payment_tokens (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        VARCHAR(64)  NOT NULL UNIQUE,
  display_id      VARCHAR(32)  NOT NULL,
  token_hash      CHAR(64)     NOT NULL UNIQUE, -- SHA-256 dari signed token
  customer_email  VARCHAR(255) NOT NULL,
  customer_phone  VARCHAR(32)  NOT NULL,
  expires_at      TIMESTAMPTZ  NOT NULL,
  revoked_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
