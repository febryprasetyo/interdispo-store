#!/usr/bin/env bash
# Reset a sandbox database to the golden snapshot + deterministic QA fixtures (QA A10).
# Run before a regression pass so every run starts from the same data.
#
#   infra/scripts/sandbox-reset.sh                       # live sandbox (asks for confirmation)
#   infra/scripts/sandbox-reset.sh --yes                  # no prompt (CI / scripted)
#   infra/scripts/sandbox-reset.sh --target interdispo_sandbox_qa --keep-target-app
#                                                         # rehearse on a copy; app keeps running on the live DB
#   infra/scripts/sandbox-reset.sh --dump path/to/other.dump
#
# What it does:
#   1. Guard: target must be a *sandbox* DB, never *production*; the dump must come from a sandbox DB.
#   2. Drop + recreate the target, restore the snapshot (customers/orders/payments are not in it).
#   3. Clean-up: remove customer login identities, zero stock reservations and promo usage.
#   4. Apply schema migrations (Medusa + custom SQL) so an older snapshot matches the current code.
#   5. Apply QA fixtures (stock 0/1/many, QA-* promos) via seed-sandbox-fixtures.ts.
#   6. Live sandbox only: restart the backend so it reconnects and drops in-memory caches.
#
# Everything in the target database that is not in the snapshot is lost (test orders, test customers).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
pg_container="${SANDBOX_PG_CONTAINER:-interdispo-postgres}"
app_container="${SANDBOX_APP_CONTAINER:-interdispo-backend}"
live_db="${SANDBOX_DB:-interdispo_sandbox}"
target="$live_db"
dump="$ROOT/infra/sandbox/snapshots/sandbox-golden.dump"
assume_yes=0
restart_app=1

log() { printf '[sandbox-reset] %s\n' "$*"; }
die() { printf '[sandbox-reset] ERROR: %s\n' "$*" >&2; exit 1; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --yes) assume_yes=1 ;;
    --target) target="$2"; shift ;;
    --dump) dump="$2"; shift ;;
    --keep-target-app) restart_app=0 ;;
    *) die "unknown argument: $1" ;;
  esac
  shift
done

# --- 1. Guards -------------------------------------------------------------------------------
[[ "$target" =~ ^[a-z0-9_]+$ ]] || die "invalid target name: $target"
[[ "$target" == *sandbox* ]] || die "target must be a sandbox database (got $target)"
[[ "$target" != *production* ]] || die "refusing to touch a production database ($target)"
[[ -s "$dump" ]] || die "snapshot not found: $dump (create one with infra/scripts/sandbox-snapshot.sh)"

src_db="$(docker exec -i "$pg_container" pg_restore -l < "$dump" | sed -n 's/^;[[:space:]]*dbname: //p' | head -1)"
[[ -n "$src_db" ]] || die "cannot read the source database name from the dump header"
if [[ "$src_db" == *production* || "$src_db" != *sandbox* ]]; then
  die "dump comes from '$src_db': production (or non-sandbox) data must never be loaded into sandbox. Use anonymised sandbox data only."
fi

if [[ $assume_yes -ne 1 ]]; then
  printf 'This ERASES all data in database "%s" and restores %s.\nType the database name to continue: ' "$target" "$(basename "$dump")"
  read -r answer
  [[ "$answer" == "$target" ]] || die "aborted"
fi

pg() { docker exec -i "$pg_container" sh -c "psql -U \"\$POSTGRES_USER\" -d '$1' -v ON_ERROR_STOP=1 -q -At"; }
# Runs a command in the backend container with the database URLs pointed at $target. The URL is
# rewritten inside the container, so credentials are never printed.
app_on_target() {
  docker exec -i -w /app/apps/backend -e QA_TARGET_DB="$target" "$app_container" sh -c '
    url="${DIRECT_DATABASE_URL:-$DATABASE_URL}"
    base="${url%%\?*}"; query="${url#"$base"}"
    export DIRECT_DATABASE_URL="${base%/*}/$QA_TARGET_DB$query"
    export DATABASE_URL="$DIRECT_DATABASE_URL"
    '"$1"
}

start=$SECONDS
# --- 2. Recreate + restore -------------------------------------------------------------------
log "1/5 recreate $target"
printf 'DROP DATABASE IF EXISTS "%s" WITH (FORCE);\nCREATE DATABASE "%s";\n' "$target" "$target" | pg postgres
log "2/5 restore $(basename "$dump") (source: $src_db)"
docker exec -i "$pg_container" sh -c "pg_restore -U \"\$POSTGRES_USER\" -d '$target' --no-owner --no-privileges --exit-on-error" < "$dump"

# --- 3. Clean-up -----------------------------------------------------------------------------
log "3/5 remove customer logins, zero reservations and promo usage"
pg "$target" <<'SQL'
DELETE FROM provider_identity WHERE auth_identity_id IN (
  SELECT id FROM auth_identity WHERE NOT (COALESCE(app_metadata, '{}'::jsonb) ? 'user_id'));
DELETE FROM auth_identity WHERE NOT (COALESCE(app_metadata, '{}'::jsonb) ? 'user_id');
UPDATE inventory_level SET reserved_quantity = 0 WHERE reserved_quantity <> 0;
UPDATE promotion SET used = 0 WHERE used <> 0;
UPDATE promotion_campaign_budget SET used = 0 WHERE used <> 0;
SQL

# --- 4. Migrations ---------------------------------------------------------------------------
log "4/5 migrations (medusa db:migrate + custom SQL)"
app_on_target "npx medusa db:migrate >/dev/null && npx ts-node --transpile-only src/migrations/run-migrations.ts >/dev/null"

# --- 5. Fixtures -----------------------------------------------------------------------------
log "5/5 QA fixtures"
app_on_target "npx medusa exec ./src/scripts/seed-sandbox-fixtures.ts 2>&1 | grep -E '\\[fixtures\\]|Error' "

if [[ "$target" == "$live_db" && $restart_app -eq 1 ]]; then
  log "restarting $app_container (connections were dropped)"
  docker restart "$app_container" >/dev/null
fi

summary="$(pg "$target" <<'SQL'
select 'products=' || count(*) from product where deleted_at is null
union all select 'customers=' || count(*) from customer
union all select 'orders=' || count(*) from "order"
union all select 'admin_users=' || count(*) from "user" where deleted_at is null
union all select 'qa_promos=' || count(*) from promotion where code like 'QA-%' and deleted_at is null
SQL
)"
log "done in $((SECONDS - start))s: $(echo "$summary" | tr '\n' ' ')"
