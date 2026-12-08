#!/usr/bin/env bash
# Capture the sandbox "golden" state (QA A10): catalog, CMS, store settings, shipping config,
# promotions and admin accounts — WITHOUT customers, carts, orders, payments, shipments,
# notifications or return claims. sandbox-reset.sh restores it and re-applies the QA fixtures.
#
#   infra/scripts/sandbox-snapshot.sh            # writes infra/sandbox/snapshots/sandbox-golden.dump
#
# Take a new snapshot only after deliberate catalog/CMS changes in sandbox Admin, from a sandbox
# that holds test data only. Never point this at a production database.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
pg_container="${SANDBOX_PG_CONTAINER:-interdispo-postgres}"
src_db="${SANDBOX_DB:-interdispo_sandbox}"
out_dir="${SANDBOX_SNAPSHOT_DIR:-$ROOT/infra/sandbox/snapshots}"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"

log() { printf '[sandbox-snapshot] %s\n' "$*"; }
die() { printf '[sandbox-snapshot] ERROR: %s\n' "$*" >&2; exit 1; }

[[ "$src_db" == *sandbox* && "$src_db" != *production* ]] || die "source DB must be a sandbox database (got $src_db)"

# Transactional and personal data: structure is kept, rows are not.
EXCLUDE_DATA=(
  'cart*' 'order*'
  payment payment_collection payment_session payment_collection_payment_providers capture refund credit_line
  fulfillment fulfillment_address fulfillment_item fulfillment_label
  return return_item return_fulfillment
  reservation_item notification workflow_execution
  customer customer_address customer_group_customer customer_account_holder
  auth_password_reset_token auth_verification
  interdispo_order_meta interdispo_payment_attempts interdispo_notification_logs interdispo_shipments
  interdispo_return_claims interdispo_password_reset_tokens interdispo_privacy_erasure_log interdispo_rbac_audit_log
)
args=()
for t in "${EXCLUDE_DATA[@]}"; do args+=("--exclude-table-data=public.$t"); done

mkdir -p "$out_dir"
file="$out_dir/sandbox-golden-$stamp.dump"
log "dumping $pg_container/$src_db (without transactional/customer rows)"
docker exec "$pg_container" sh -c "pg_dump -U \"\$POSTGRES_USER\" -d '$src_db' --format=custom --compress=9 --no-owner --no-privileges $(printf "'%s' " "${args[@]}")" > "$file"
[[ -s "$file" ]] || die "empty dump"
cp "$file" "$out_dir/sandbox-golden.dump"

summary="$(docker exec -i "$pg_container" sh -c "psql -U \"\$POSTGRES_USER\" -d '$src_db' -At" <<'SQL'
select 'products=' || count(*) from product where deleted_at is null
union all select 'variants=' || count(*) from product_variant where deleted_at is null
union all select 'categories=' || count(*) from product_category where deleted_at is null
union all select 'admin_users=' || count(*) from "user" where deleted_at is null
union all select 'promotions=' || count(*) from promotion where deleted_at is null
union all select 'cms_sections=' || count(*) from interdispo_cms_sections
SQL
)"
printf 'source=%s\ncreated_at=%s\ngit=%s\n%s\n' "$src_db" "$stamp" "$(git -C "$ROOT" rev-parse --short HEAD)" "$summary" \
  > "$out_dir/sandbox-golden.meta"
log "OK $file ($(du -h "$file" | cut -f1)); latest -> sandbox-golden.dump"
log "$(echo "$summary" | tr '\n' ' ')"
