#!/usr/bin/env bash
# Read-only check (QA A10): does the sandbox hold personal data that looks real?
# Sandbox must contain test data only. Real customer data never goes into sandbox; if some got in
# (e.g. a colleague tested with a personal email/phone), anonymise it with Admin → Pelanggan →
# "Hapus Data Pribadi (UU PDP)" or reset the sandbox (sandbox-reset.sh).
#
#   infra/scripts/sandbox-pii-check.sh            # exit 1 when something looks real
#
# Test identities that are accepted: emails on example.com/.org/.net, *.test, *.invalid,
# interdispo.id (internal admin/QA accounts); phone numbers 0811-0000-xxxx / 0812-0000-xxxx (or 62…).
set -euo pipefail

pg_container="${SANDBOX_PG_CONTAINER:-interdispo-postgres}"
db="${SANDBOX_DB:-interdispo_sandbox}"
[[ "$db" == *sandbox* && "$db" != *production* ]] || { echo "[sandbox-pii-check] only for sandbox databases" >&2; exit 2; }

report="$(docker exec -i "$pg_container" sh -c "psql -U \"\$POSTGRES_USER\" -d '$db' -At -F '|'" <<'SQL'
WITH test_email AS (
  SELECT '(@example\.(com|org|net)|\.test|\.invalid|@interdispo\.id)$'::text AS re
), test_phone AS (
  SELECT '^(\+?62|0)81[12]0000[0-9]{4}$'::text AS re
)
SELECT 'customer_email', COUNT(*),
       string_agg(DISTINCT left(email, 1) || '***@' || split_part(email, '@', 2), ', ')
FROM customer, test_email
WHERE deleted_at IS NULL AND email IS NOT NULL AND email !~* test_email.re
UNION ALL
SELECT 'order_email', COUNT(*),
       string_agg(DISTINCT left(email, 1) || '***@' || split_part(email, '@', 2), ', ')
FROM "order", test_email
WHERE email IS NOT NULL AND email !~* test_email.re
UNION ALL
SELECT 'order_phone', COUNT(*), string_agg(DISTINCT left(regexp_replace(metadata->>'customer_phone', '\D', '', 'g'), 4) || '****', ', ')
FROM "order", test_phone
WHERE metadata->>'customer_phone' IS NOT NULL
  AND regexp_replace(metadata->>'customer_phone', '[^0-9+]', '', 'g') !~ test_phone.re;
SQL
)"

status=0
while IFS='|' read -r what count sample; do
  if [[ "$count" -gt 0 ]]; then
    printf '[sandbox-pii-check] WARN %-15s %3s row(s) not on a test domain/number: %s\n' "$what" "$count" "$sample"
    status=1
  else
    printf '[sandbox-pii-check] ok   %-15s\n' "$what"
  fi
done <<< "$report"
exit $status
