#!/usr/bin/env bash
# Restore an encrypted PostgreSQL backup made by backup-postgres-r2.sh.
#
#   restore-postgres-r2.sh <backup>  [--target-url postgres://user:pass@host:port/db]
#
# <backup> is either a local file (*.dump.age / *.dump.gpg) or an R2 key such as
# "daily/interdispo_production_20261208T000000Z.dump.age" (downloaded with the aws CLI).
# The checksum (<backup>.sha256) is verified before decrypting. Decryption uses BACKUP_AGE_IDENTITY
# (age key file) or BACKUP_GPG_PASSPHRASE.
#
# Safety: the target database must be EMPTY (no tables in public) unless RESTORE_ALLOW_NONEMPTY=1, and a
# target whose name ends in "_production" additionally needs RESTORE_INTO_PRODUCTION=1. Restore into a
# fresh database first and switch over deliberately (docs/ops runbook).
set -euo pipefail

backup="${1:?usage: restore-postgres-r2.sh <file-or-r2-key> --target-url <postgres-url>}"
shift
target_url=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --target-url) target_url="${2:?}"; shift 2 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done
target_url="${target_url:-${RESTORE_TARGET_URL:-}}"
[[ -n "$target_url" ]] || { echo "set --target-url or RESTORE_TARGET_URL" >&2; exit 2; }

log() { printf '[%s] [restore-postgres] %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*"; }

# Backups are dumped by the Postgres 16 server image; an older host pg_restore cannot read them, so the
# client tools run from PG_CLIENT_IMAGE (host network) unless the host has v16+.
PG_CLIENT_IMAGE="${PG_CLIENT_IMAGE:-postgres:16-alpine}"
host_pg_major="$(pg_restore --version 2>/dev/null | grep -oE '[0-9]+' | head -1 || true)"
pgtool() {
  local tool="$1"; shift
  if [[ -n "$host_pg_major" && "$host_pg_major" -ge 16 ]]; then "$tool" "$@"
  else docker run --rm -i --network host -v "$work:$work" "$PG_CLIENT_IMAGE" "$tool" "$@"; fi
}

work="$(mktemp -d /tmp/interdispo-pg-restore.XXXXXX)"
trap 'rm -rf "$work"' EXIT

if [[ -f "$backup" ]]; then
  cp "$backup" "$work/"
  [[ -f "$backup.sha256" ]] && cp "$backup.sha256" "$work/"
else
  : "${R2_ENDPOINT_URL:?R2_ENDPOINT_URL is required to download from R2}"
  export AWS_ACCESS_KEY_ID="${R2_BACKUP_ACCESS_KEY_ID:?}" AWS_SECRET_ACCESS_KEY="${R2_BACKUP_SECRET_ACCESS_KEY:?}" AWS_DEFAULT_REGION=auto
  bucket="${R2_BACKUP_BUCKET:-interdispo-db-backups}"
  log "Downloading s3://$bucket/$backup ..."
  aws s3 cp "s3://$bucket/$backup" "$work/" --endpoint-url "$R2_ENDPOINT_URL" --only-show-errors
  aws s3 cp "s3://$bucket/$backup.sha256" "$work/" --endpoint-url "$R2_ENDPOINT_URL" --only-show-errors
fi
file="$work/$(basename "$backup")"

if [[ -f "$file.sha256" ]]; then
  (cd "$work" && sha256sum --check --quiet "$(basename "$file").sha256") || { log "ERROR: checksum mismatch"; exit 1; }
  log "Checksum OK"
else
  log "WARNING: no .sha256 next to the backup; integrity not verified"
fi

dump="$work/restore.dump"
case "$file" in
  *.age)
    command -v age >/dev/null || { log "ERROR: 'age' is not installed"; exit 1; }
    age --decrypt --identity "${BACKUP_AGE_IDENTITY:?BACKUP_AGE_IDENTITY (age key file) is required}" --output "$dump" "$file" ;;
  *.gpg)
    printf '%s' "${BACKUP_GPG_PASSPHRASE:?BACKUP_GPG_PASSPHRASE is required}" |
      gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 0 --decrypt --output "$dump" "$file" ;;
  *) log "ERROR: expected a .age or .gpg backup"; exit 1 ;;
esac
log "Decrypted ($(du -h "$dump" | cut -f1))"

db_name="${target_url##*/}"; db_name="${db_name%%\?*}"
if [[ "$db_name" == *_production && "${RESTORE_INTO_PRODUCTION:-}" != "1" ]]; then
  log "ERROR: refusing to restore into '$db_name' without RESTORE_INTO_PRODUCTION=1"; exit 3
fi
tables="$(pgtool psql "$target_url" -Atc "select count(*) from information_schema.tables where table_schema='public'")"
if [[ "$tables" != "0" && "${RESTORE_ALLOW_NONEMPTY:-}" != "1" ]]; then
  log "ERROR: target '$db_name' already has $tables tables; restore into an empty database"; exit 3
fi

log "Restoring into '$db_name' ..."
pgtool pg_restore --dbname="$target_url" --no-owner --no-privileges --exit-on-error "$dump"
log "Restore completed: $(pgtool psql "$target_url" -Atc "select count(*) from information_schema.tables where table_schema='public'") tables"
