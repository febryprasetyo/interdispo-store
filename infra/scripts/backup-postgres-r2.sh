#!/usr/bin/env bash
# Encrypted Off-Site PostgreSQL Backup to Cloudflare R2 (Every 6 Hours)
# Retention: 7 days for 6-hourly backups, 30 days for daily backups
# Reference: docs/ops/vps-rumahweb-runbook.md Section 5
#
# Cron example (VPS Rumahweb XL / X2L):
#   0 */6 * * * /home/cmc/app/interdispo/infra/scripts/backup-postgres-r2.sh >> /var/log/interdispo-backup.log 2>&1

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
ENV_FILE="${ENV_FILE:-${PROJECT_ROOT}/.env}"

if [[ -f "${ENV_FILE}" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

COMPOSE_FILE="${COMPOSE_FILE:-${PROJECT_ROOT}/docker-compose.prod.yml}"
POSTGRES_SERVICE="${POSTGRES_SERVICE:-postgres}"
POSTGRES_USER="${POSTGRES_USER:?POSTGRES_USER is required}"
POSTGRES_DB="${POSTGRES_DB:?POSTGRES_DB is required}"

R2_ENDPOINT_URL="${R2_ENDPOINT_URL:?R2_ENDPOINT_URL is required (e.g. https://<account_id>.r2.cloudflarestorage.com)}"
R2_BACKUP_BUCKET="${R2_BACKUP_BUCKET:-interdispo-db-backups}"
R2_BACKUP_ACCESS_KEY_ID="${R2_BACKUP_ACCESS_KEY_ID:?R2_BACKUP_ACCESS_KEY_ID is required}"
R2_BACKUP_SECRET_ACCESS_KEY="${R2_BACKUP_SECRET_ACCESS_KEY:?R2_BACKUP_SECRET_ACCESS_KEY is required}"

RETENTION_HOURLY_DAYS="${BACKUP_RETENTION_HOURLY_DAYS:-7}"
RETENTION_DAILY_DAYS="${BACKUP_RETENTION_DAILY_DAYS:-30}"

TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
HOUR_UTC="$(date -u +%H)"
TMP_DIR="$(mktemp -d /tmp/interdispo-pg-backup.XXXXXX)"

cleanup() {
  rm -rf "${TMP_DIR}"
}
trap cleanup EXIT

RAW_DUMP="${TMP_DIR}/${POSTGRES_DB}_${TIMESTAMP}.dump"
FINAL_FILE=""
EXT=""

log() {
  printf '[%s] [backup-postgres-r2] %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*"
}

log "Starting PostgreSQL custom-format dump for database '${POSTGRES_DB}'..."
if [[ -n "${PGHOST:-}" ]]; then
  pg_dump \
    --host="${PGHOST}" \
    --port="${PGPORT:-5432}" \
    --username="${POSTGRES_USER}" \
    --dbname="${POSTGRES_DB}" \
    --format=custom \
    --compress=9 \
    --no-owner \
    --no-privileges \
    --file="${RAW_DUMP}"
else
  docker compose -f "${COMPOSE_FILE}" exec -T "${POSTGRES_SERVICE}" \
    pg_dump \
      --username="${POSTGRES_USER}" \
      --dbname="${POSTGRES_DB}" \
      --format=custom \
      --compress=9 \
      --no-owner \
      --no-privileges > "${RAW_DUMP}"
fi

if [[ ! -s "${RAW_DUMP}" ]]; then
  log "ERROR: Dump file is empty. Aborting."
  exit 1
fi

# Encrypt dump using age (preferred) or GPG AES-256
if [[ -n "${BACKUP_AGE_RECIPIENT:-}" ]]; then
  command -v age >/dev/null 2>&1 || { log "ERROR: 'age' is not installed"; exit 1; }
  EXT="dump.age"
  FINAL_FILE="${TMP_DIR}/${POSTGRES_DB}_${TIMESTAMP}.${EXT}"
  log "Encrypting backup with age..."
  age --recipient "${BACKUP_AGE_RECIPIENT}" --output "${FINAL_FILE}" "${RAW_DUMP}"
elif [[ -n "${BACKUP_GPG_PASSPHRASE:-}" ]]; then
  command -v gpg >/dev/null 2>&1 || { log "ERROR: 'gpg' is not installed"; exit 1; }
  EXT="dump.gpg"
  FINAL_FILE="${TMP_DIR}/${POSTGRES_DB}_${TIMESTAMP}.${EXT}"
  log "Encrypting backup with GPG AES-256..."
  printf '%s' "${BACKUP_GPG_PASSPHRASE}" | gpg \
    --batch --yes --pinentry-mode loopback \
    --passphrase-fd 0 \
    --symmetric --cipher-algo AES256 \
    --output "${FINAL_FILE}" "${RAW_DUMP}"
else
  log "ERROR: Set BACKUP_AGE_RECIPIENT or BACKUP_GPG_PASSPHRASE. Unencrypted off-site backups are forbidden."
  exit 1
fi

rm -f "${RAW_DUMP}"

# Generate SHA-256 checksum
CHECKSUM_FILE="${FINAL_FILE}.sha256"
(cd "${TMP_DIR}" && sha256sum "$(basename "${FINAL_FILE}")" > "${CHECKSUM_FILE}")

export AWS_ACCESS_KEY_ID="${R2_BACKUP_ACCESS_KEY_ID}"
export AWS_SECRET_ACCESS_KEY="${R2_BACKUP_SECRET_ACCESS_KEY}"
export AWS_DEFAULT_REGION="auto"

command -v aws >/dev/null 2>&1 || { log "ERROR: 'aws' CLI is not installed"; exit 1; }

BASENAME="$(basename "${FINAL_FILE}")"
HOURLY_PREFIX="hourly"
DAILY_PREFIX="daily"

log "Uploading encrypted backup to s3://${R2_BACKUP_BUCKET}/${HOURLY_PREFIX}/${BASENAME}..."
aws s3 cp "${FINAL_FILE}" "s3://${R2_BACKUP_BUCKET}/${HOURLY_PREFIX}/${BASENAME}" \
  --endpoint-url "${R2_ENDPOINT_URL}" --only-show-errors
aws s3 cp "${CHECKSUM_FILE}" "s3://${R2_BACKUP_BUCKET}/${HOURLY_PREFIX}/${BASENAME}.sha256" \
  --endpoint-url "${R2_ENDPOINT_URL}" --only-show-errors

# Promote 00:00 UTC backup into daily retention prefix
if [[ "${HOUR_UTC}" == "00" || "${FORCE_DAILY_BACKUP:-false}" == "true" ]]; then
  log "Promoting snapshot to s3://${R2_BACKUP_BUCKET}/${DAILY_PREFIX}/${BASENAME}..."
  aws s3 cp "${FINAL_FILE}" "s3://${R2_BACKUP_BUCKET}/${DAILY_PREFIX}/${BASENAME}" \
    --endpoint-url "${R2_ENDPOINT_URL}" --only-show-errors
  aws s3 cp "${CHECKSUM_FILE}" "s3://${R2_BACKUP_BUCKET}/${DAILY_PREFIX}/${BASENAME}.sha256" \
    --endpoint-url "${R2_ENDPOINT_URL}" --only-show-errors
fi

prune_prefix() {
  local prefix="$1"
  local keep_days="$2"
  local cutoff_epoch
  cutoff_epoch="$(date -u -d "-${keep_days} days" +%s)"

  log "Pruning s3://${R2_BACKUP_BUCKET}/${prefix}/ older than ${keep_days} days..."
  aws s3api list-objects-v2 \
    --bucket "${R2_BACKUP_BUCKET}" \
    --prefix "${prefix}/" \
    --endpoint-url "${R2_ENDPOINT_URL}" \
    --query 'Contents[].[Key,LastModified]' \
    --output text 2>/dev/null | while read -r key last_modified; do
      [[ -z "${key}" || "${key}" == "None" ]] && continue
      local obj_epoch
      obj_epoch="$(date -u -d "${last_modified}" +%s)"
      if (( obj_epoch < cutoff_epoch )); then
        log "Deleting expired backup: ${key}"
        aws s3 rm "s3://${R2_BACKUP_BUCKET}/${key}" \
          --endpoint-url "${R2_ENDPOINT_URL}" --only-show-errors
      fi
    done
}

prune_prefix "${HOURLY_PREFIX}" "${RETENTION_HOURLY_DAYS}"
prune_prefix "${DAILY_PREFIX}" "${RETENTION_DAILY_DAYS}"

log "Backup completed successfully: ${BASENAME}"
