-- Migration: 010_payment_attempts_one_pending.sql
-- Zero Duplicate Payment: at most one 'pending' payment attempt per order, enforced by the DB
-- (previously only by application code, which is not locked against concurrent charges).
--
-- Re-runnable (run-migrations.ts executes every file each time). If existing data already
-- violates the rule, this migration stops with the offending order_ids instead of silently
-- skipping. Resolve them first (keep the newest pending attempt, cancel the rest), e.g.:
--
--   UPDATE interdispo_payment_attempts a SET transaction_status = 'cancel', updated_at = NOW()
--   WHERE a.transaction_status = 'pending'
--     AND EXISTS (SELECT 1 FROM interdispo_payment_attempts b
--                 WHERE b.order_id = a.order_id AND b.transaction_status = 'pending'
--                   AND b.attempt_no > a.attempt_no);
--
-- Cancel the matching transactions at Midtrans too if they are live.

DO $$
DECLARE
  offenders TEXT;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'interdispo_payment_attempts'
      AND indexname = 'idx_interdispo_payment_attempts_one_pending_per_order'
  ) THEN
    SELECT string_agg(order_id || ' (' || cnt || ')', ', ')
      INTO offenders
      FROM (
        SELECT order_id, COUNT(*) AS cnt
        FROM interdispo_payment_attempts
        WHERE transaction_status = 'pending'
        GROUP BY order_id
        HAVING COUNT(*) > 1
      ) dup;

    IF offenders IS NOT NULL THEN
      RAISE EXCEPTION
        '010_payment_attempts_one_pending: order dengan >1 attempt pending harus dibereskan dulu: %',
        offenders;
    END IF;

    CREATE UNIQUE INDEX idx_interdispo_payment_attempts_one_pending_per_order
      ON interdispo_payment_attempts (order_id)
      WHERE transaction_status = 'pending';
  END IF;
END $$;
