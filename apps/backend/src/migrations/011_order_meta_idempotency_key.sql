-- Migration: 011_order_meta_idempotency_key.sql
-- Zero Double Order (PRD FR-04 / AC-2): the checkout Idempotency-Key becomes DB-unique.
-- The application also serializes same-key checkouts with pg_advisory_xact_lock, so this
-- index is the last line of defence, not the primary mechanism.
--
-- Re-runnable. Backfills the key from order.metadata for existing orders; if two existing
-- orders share a key, the backfill keeps it only on the oldest one (later duplicates are
-- left NULL so the index can be created; they are reported by the NOTICE below).

ALTER TABLE interdispo_order_meta
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

DO $$
DECLARE
  dup_count INT;
BEGIN
  WITH keyed AS (
    SELECT m.order_id,
           o.metadata->>'idempotency_key' AS key,
           ROW_NUMBER() OVER (
             PARTITION BY o.metadata->>'idempotency_key' ORDER BY o.created_at, m.order_id
           ) AS rn
    FROM interdispo_order_meta m
    JOIN "order" o ON o.id = m.order_id
    WHERE m.idempotency_key IS NULL
      AND COALESCE(o.metadata->>'idempotency_key', '') <> ''
  )
  UPDATE interdispo_order_meta m
  SET idempotency_key = k.key
  FROM keyed k
  WHERE m.order_id = k.order_id
    AND k.rn = 1
    AND NOT EXISTS (
      SELECT 1 FROM interdispo_order_meta x WHERE x.idempotency_key = k.key
    );

  SELECT COUNT(*) INTO dup_count
  FROM (
    SELECT o.metadata->>'idempotency_key'
    FROM "order" o
    WHERE COALESCE(o.metadata->>'idempotency_key', '') <> ''
    GROUP BY 1
    HAVING COUNT(*) > 1
  ) d;
  IF dup_count > 0 THEN
    RAISE NOTICE '011_order_meta_idempotency_key: % idempotency key(s) already used by more than one order (historical double orders; review them)', dup_count;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_interdispo_order_meta_idempotency_key
  ON interdispo_order_meta (idempotency_key)
  WHERE idempotency_key IS NOT NULL;
