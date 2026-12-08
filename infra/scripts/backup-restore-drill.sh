#!/usr/bin/env bash
# Backup → restore drill (QA A8): proves a backup made the same way as backup-postgres-r2.sh can be
# decrypted and restored, and that every table comes back with the same row count.
#
#   DRILL_SOURCE_CONTAINER=interdispo-postgres DRILL_SOURCE_DB=interdispo_sandbox infra/scripts/backup-restore-drill.sh
#
# Uses GPG AES-256 with a one-off passphrase (or BACKUP_GPG_PASSPHRASE), restores into a throwaway
# postgres:16 container via restore-postgres-r2.sh, compares counts, then removes everything.
# Run it monthly and after backup-script changes; record the result in the QA checklist (A8).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
src_container="${DRILL_SOURCE_CONTAINER:-interdispo-postgres}"
src_db="${DRILL_SOURCE_DB:-interdispo_sandbox}"
image="${DRILL_PG_IMAGE:-postgres:16-alpine}"
name="restore-drill-$$"
port="${DRILL_PORT:-55499}"
work="$(mktemp -d /tmp/interdispo-restore-drill.XXXXXX)"
export BACKUP_GPG_PASSPHRASE="${BACKUP_GPG_PASSPHRASE:-$(head -c 32 /dev/urandom | base64)}"

log() { printf '[%s] [restore-drill] %s\n' "$(date -u +%H:%M:%S)" "$*"; }
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf "$work"; }
trap cleanup EXIT

src_psql() { docker exec -i "$src_container" sh -c "psql -U \"\$POSTGRES_USER\" -d '$src_db' -At $*"; }
COUNTS_SQL="select string_agg(format('select %L as t, count(*) as n from public.%I', table_name, table_name), ' union all ') from information_schema.tables where table_schema='public' and table_type='BASE TABLE'"

drill_start=$SECONDS
log "1/5 dump $src_container/$src_db (custom format, like the backup script)"
docker exec "$src_container" sh -c "pg_dump -U \"\$POSTGRES_USER\" -d '$src_db' --format=custom --compress=9 --no-owner --no-privileges" > "$work/drill.dump"
[[ -s "$work/drill.dump" ]] || { log "ERROR: empty dump"; exit 1; }
counts_query="$(src_psql -c "\"$COUNTS_SQL\"")"
src_psql -c "\"$counts_query order by 1\"" > "$work/source.counts"

log "2/5 encrypt (GPG AES-256) + checksum"
printf '%s' "$BACKUP_GPG_PASSPHRASE" | gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 0 \
  --symmetric --cipher-algo AES256 --output "$work/drill.dump.gpg" "$work/drill.dump"
rm -f "$work/drill.dump"
(cd "$work" && sha256sum drill.dump.gpg > drill.dump.gpg.sha256)

log "3/5 start throwaway $image on 127.0.0.1:$port"
docker run -d --name "$name" -e POSTGRES_USER=drill -e POSTGRES_PASSWORD=drill -e POSTGRES_DB=drill_restore \
  -p "127.0.0.1:$port:5432" "$image" >/dev/null
for _ in $(seq 1 30); do docker exec "$name" pg_isready -U drill -d drill_restore >/dev/null 2>&1 && break; sleep 1; done
sleep 2

log "4/5 restore with restore-postgres-r2.sh"
restore_start=$SECONDS
"$here/restore-postgres-r2.sh" "$work/drill.dump.gpg" --target-url "postgres://drill:drill@127.0.0.1:$port/drill_restore"
restore_secs=$((SECONDS - restore_start))

log "5/5 compare row counts per table"
docker exec -i "$name" psql -U drill -d drill_restore -At -c "$counts_query order by 1" > "$work/restored.counts"
tables="$(wc -l < "$work/source.counts")"
if diff -u "$work/source.counts" "$work/restored.counts" > "$work/diff.txt"; then
  rows="$(awk -F'|' '{s+=$2} END {print s}' "$work/source.counts")"
  log "PASS: $tables tables, $rows rows restored identically"
  # A9: restore time is the database part of RTO (add download from R2 + app restart for the full RTO).
  log "TIMING: restore ${restore_secs}s, whole drill $((SECONDS - drill_start))s, dump size $(du -h "$work/drill.dump.gpg" | cut -f1)"
else
  log "FAIL: row counts differ"; cat "$work/diff.txt"; exit 1
fi
