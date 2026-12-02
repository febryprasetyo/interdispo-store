-- Storefront Unification, Live-Ready Providers & Operational Admin Tables (SDD §4.1)

-- 1. Midtrans Core API payment attempts (mock & live)
CREATE TABLE IF NOT EXISTS interdispo_payment_attempts (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  display_id TEXT NOT NULL,
  attempt_no INT NOT NULL,
  midtrans_order_id TEXT UNIQUE NOT NULL,
  channel TEXT NOT NULL,
  provider_mode TEXT NOT NULL CHECK (provider_mode IN ('mock', 'live')),
  transaction_id TEXT,
  payment_type TEXT NOT NULL,
  transaction_status TEXT NOT NULL,
  gross_amount BIGINT NOT NULL,
  instructions JSONB NOT NULL,
  raw_response JSONB,
  expires_at TIMESTAMPTZ NOT NULL,
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_order_attempt
  ON interdispo_payment_attempts (order_id, attempt_no DESC);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_display_id
  ON interdispo_payment_attempts (display_id);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_status_expires
  ON interdispo_payment_attempts (transaction_status, expires_at);

-- 2. Biteship shipments & tracking history (mock & live)
CREATE TABLE IF NOT EXISTS interdispo_shipments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  display_id TEXT NOT NULL,
  provider_mode TEXT NOT NULL CHECK (provider_mode IN ('mock', 'live')),
  biteship_order_id TEXT UNIQUE,
  waybill_id TEXT,
  courier_code TEXT NOT NULL,
  courier_service_code TEXT NOT NULL,
  courier_name TEXT NOT NULL,
  service_name TEXT NOT NULL,
  shipping_fee BIGINT NOT NULL,
  insurance_fee BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  area_id TEXT NOT NULL,
  destination_snapshot JSONB NOT NULL,
  tracking_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shipments_order_id
  ON interdispo_shipments (order_id);

CREATE INDEX IF NOT EXISTS idx_shipments_display_id
  ON interdispo_shipments (display_id);

CREATE INDEX IF NOT EXISTS idx_shipments_waybill_id
  ON interdispo_shipments (waybill_id);

CREATE INDEX IF NOT EXISTS idx_shipments_status
  ON interdispo_shipments (status);

-- 3. Return & unboxing video claims
CREATE TABLE IF NOT EXISTS interdispo_return_claims (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  display_id TEXT NOT NULL,
  customer_id TEXT,
  customer_name TEXT NOT NULL,
  customer_contact TEXT NOT NULL,
  reason TEXT NOT NULL,
  description TEXT NOT NULL,
  unboxing_video_url TEXT NOT NULL,
  photo_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  items JSONB NOT NULL,
  refund_amount BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('pending_review', 'approved', 'rejected', 'refunded')),
  reviewer_email TEXT,
  review_note TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_return_claims_status_created
  ON interdispo_return_claims (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_return_claims_display_id
  ON interdispo_return_claims (display_id);

-- 4. CMS static informational & policy pages (/info/[slug])
CREATE TABLE IF NOT EXISTS interdispo_static_pages (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  badge TEXT,
  content_html TEXT NOT NULL DEFAULT '',
  seo_title TEXT,
  seo_description TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_static_pages_status_slug
  ON interdispo_static_pages (status, slug);

-- 5. Shipping destination areas (for MockBiteshipProvider & local index)
CREATE TABLE IF NOT EXISTS interdispo_shipping_areas (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  province TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  zone_multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  instant_available BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_shipping_areas_active_postal
  ON interdispo_shipping_areas (is_active, postal_code);

CREATE INDEX IF NOT EXISTS idx_shipping_areas_city_district
  ON interdispo_shipping_areas (LOWER(city), LOWER(district));

CREATE INDEX IF NOT EXISTS idx_shipping_areas_label_lower
  ON interdispo_shipping_areas (LOWER(label));

-- 6. Indexed order metadata companion table (guest lookup, tracking, overview)
CREATE TABLE IF NOT EXISTS interdispo_order_meta (
  order_id TEXT PRIMARY KEY,
  display_id TEXT UNIQUE NOT NULL,
  guest_token_hash TEXT NOT NULL,
  customer_contact TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  payment_mode TEXT NOT NULL,
  shipping_mode TEXT NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_meta_status_expires
  ON interdispo_order_meta (payment_status, expires_at);

CREATE INDEX IF NOT EXISTS idx_order_meta_customer_contact
  ON interdispo_order_meta (LOWER(customer_contact));
