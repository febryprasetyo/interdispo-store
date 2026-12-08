-- QA A8: every published product must show a permit number (Nomor Izin Edar) that exists, is active and
-- is not expired in Master AKD/AKL. Run per release and monthly:
--   docker exec -i interdispo-postgres sh -c 'psql -U "$POSTGRES_USER" -d interdispo_production' < infra/scripts/check-akd-compliance.sql
-- Numbers are compared by digits (+ AKD/AKL type when the product states it), so "AKD 10902310618" and a
-- Master row "10902310618" with jenis AKD match.
\pset footer off
WITH products AS (
  SELECT handle,
         NULLIF(TRIM(metadata->>'nie_akd_akl'), '') AS nie,
         NULLIF(REGEXP_REPLACE(COALESCE(metadata->>'nie_akd_akl', ''), '\D', '', 'g'), '') AS digits,
         UPPER(SUBSTRING(COALESCE(metadata->>'nie_akd_akl', '') FROM '^\s*(AKD|AKL)')) AS jenis
  FROM product
  WHERE deleted_at IS NULL AND status = 'published'
),
matched AS (
  SELECT p.*, m.nomor_izin, m.is_active, m.masa_berlaku
  FROM products p
  LEFT JOIN LATERAL (
    SELECT * FROM app_master_akd_akl m
    WHERE REGEXP_REPLACE(m.nomor_izin, '\D', '', 'g') = p.digits
      AND (p.jenis IS NULL OR UPPER(m.jenis) = p.jenis)
    ORDER BY m.is_active DESC, m.masa_berlaku DESC NULLS LAST
    LIMIT 1
  ) m ON TRUE
)
SELECT CASE
         WHEN nie IS NULL THEN '1 FAIL no permit number'
         WHEN nomor_izin IS NULL THEN '2 FAIL not in Master AKD/AKL'
         WHEN NOT is_active THEN '3 FAIL inactive in Master'
         WHEN masa_berlaku < CURRENT_DATE THEN '4 FAIL permit expired'
         WHEN masa_berlaku < CURRENT_DATE + 90 THEN '5 WARN expires within 90 days'
         ELSE '6 OK'
       END AS status,
       COUNT(*) AS products,
       STRING_AGG(handle || COALESCE(' [' || nie || ']', ''), '; ' ORDER BY handle)
         FILTER (WHERE nomor_izin IS NULL OR NOT is_active OR masa_berlaku < CURRENT_DATE + 90) AS products_to_fix
FROM matched
GROUP BY 1
ORDER BY 1;
