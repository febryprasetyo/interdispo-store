-- A6 invariants, run against the load-test database after every k6 run. Every row count must be 0.
\pset footer off
\echo '1. Overselling: inventory levels with reserved > stocked'
SELECT inventory_item_id, location_id, stocked_quantity, reserved_quantity
FROM inventory_level
WHERE deleted_at IS NULL AND reserved_quantity > stocked_quantity;

\echo '2. Reservations that do not add up to inventory_level.reserved_quantity'
SELECT il.inventory_item_id, il.reserved_quantity, COALESCE(SUM(ri.quantity), 0) AS reservation_sum
FROM inventory_level il
LEFT JOIN reservation_item ri
  ON ri.inventory_item_id = il.inventory_item_id AND ri.location_id = il.location_id AND ri.deleted_at IS NULL
WHERE il.deleted_at IS NULL
GROUP BY il.inventory_item_id, il.location_id, il.reserved_quantity
HAVING il.reserved_quantity <> COALESCE(SUM(ri.quantity), 0);

\echo '3. Double orders: more than one order per idempotency key'
SELECT idempotency_key, COUNT(*) AS orders
FROM interdispo_order_meta
WHERE idempotency_key IS NOT NULL
GROUP BY idempotency_key
HAVING COUNT(*) > 1;

\echo '4. Duplicate display ids'
SELECT display_id, COUNT(*) FROM interdispo_order_meta GROUP BY display_id HAVING COUNT(*) > 1;

\echo '5. Orders with more than one active (pending) payment attempt'
SELECT order_id, COUNT(*) AS pending_attempts
FROM interdispo_payment_attempts
WHERE transaction_status = 'pending'
GROUP BY order_id
HAVING COUNT(*) > 1;

\echo '6. Deadlocks recorded by Postgres since stats reset'
SELECT datname, deadlocks FROM pg_stat_database WHERE datname = current_database() AND deadlocks > 0;
