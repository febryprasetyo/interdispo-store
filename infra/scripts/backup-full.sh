#!/usr/bin/env bash
# Encrypted hybrid full backup for Interdispo Production (PostgreSQL + Garage S3 + .env).
# Stores rotated bundles locally (hourly/ and daily/) for Dev off-site pull-sync,
# with optional upload to Cloudflare R2 when BACKUP_R2_ENABLED=true.
#
# Usage:
#   backup-full.sh [--env-file <path>] [--local-dir <path>] [--daily] [--no-r2] [--help]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
# shellcheck source=infra/scripts/backup-lib.sh
source "${SCRIPT_DIR}/backup-lib.sh"

TAG="backup-full"
ARG_ENV_FILE=""
ARG_LOCAL_DIR=""
FORCE_DAILY_CLI="false"
NO_R2_CLI="false"

usage() {
  cat <<'EOF'
Usage: backup-full.sh [options]

Options:
  --env-file <path>   Path to .env file (default: <repo>/.env)
  --local-dir <path>  Local backup target directory (default: $HOME/backups/interdispo)
  --daily             Also promote this snapshot into daily/ retention folder
  --no-r2             Skip Cloudflare R2 upload even if BACKUP_R2_ENABLED=true
  -h, --help          Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file) ARG_ENV_FILE="${2:?--env-file requires a path}"; shift 2 ;;
    --local-dir) ARG_LOCAL_DIR="${2:?--local-dir requires a path}"; shift 2 ;;
    --daily) FORCE_DAILY_CLI="true"; shift ;;
    --no-r2) NO_R2_CLI="true"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) backup_die "${TAG}" "Unknown argument: $1" ;;
  esac
done

ENV_FILE="${ARG_ENV_FILE:-${ENV_FILE:-${PROJECT_ROOT}/.env}}"
[[ -f "${ENV_FILE}" ]] || backup_die "${TAG}" "Environment file not found: ${ENV_FILE}"
backup_load_env "${ENV_FILE}"

BACKUP_LOCAL_DIR="${ARG_LOCAL_DIR:-${BACKUP_LOCAL_DIR:-${HOME}/backups/interdispo}}"
POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-interdispo-postgres}"
GARAGE_CONTAINER="${GARAGE_CONTAINER:-interdispo-garage}"
HELPER_ALPINE_IMAGE="${HELPER_ALPINE_IMAGE:-alpine:3.20}"
POSTGRES_USER="${POSTGRES_USER:?POSTGRES_USER is required}"
POSTGRES_DB="${POSTGRES_DB:?POSTGRES_DB is required}"
RETENTION_HOURLY_DAYS="${BACKUP_RETENTION_HOURLY_DAYS:-7}"
RETENTION_DAILY_DAYS="${BACKUP_RETENTION_DAILY_DAYS:-30}"
BACKUP_R2_ENABLED="${BACKUP_R2_ENABLED:-false}"
[[ "${NO_R2_CLI}" == "true" ]] && BACKUP_R2_ENABLED="false"

TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
HOUR_UTC="$(date -u +%H)"
WORK_DIR="$(mktemp -d /tmp/interdispo-full-backup.XXXXXX)"
chmod 700 "${WORK_DIR}"
STAGE_DIR="${WORK_DIR}/stage"
mkdir -p "${STAGE_DIR}"
chmod 700 "${STAGE_DIR}"

cleanup() {
  rm -rf "${WORK_DIR}"
}
on_error() {
  local line="$1"
  backup_notify_telegram "FAIL" "Interdispo Backup Gagal" "Gagal pada baris ${line} (${TIMESTAMP}). Periksa log backup VPS."
}
trap cleanup EXIT
trap 'on_error ${LINENO}' ERR

# --- 1. PostgreSQL Dump ---
backup_log "${TAG}" "1/5 Dumping PostgreSQL '${POSTGRES_DB}' (custom format, compress=9)..."
PG_DUMP_FILE="${STAGE_DIR}/postgres.dump"
if [[ -n "${PGHOST:-}" ]]; then
  PGPASSWORD="${POSTGRES_PASSWORD:-${PGPASSWORD:-}}" pg_dump \
    --host="${PGHOST}" \
    --port="${PGPORT:-5432}" \
    --username="${POSTGRES_USER}" \
    --dbname="${POSTGRES_DB}" \
    --format=custom --compress=9 --no-owner --no-privileges \
    --file="${PG_DUMP_FILE}"
else
  docker exec "${POSTGRES_CONTAINER}" pg_dump \
    -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
    --format=custom --compress=9 --no-owner --no-privileges > "${PG_DUMP_FILE}"
fi
[[ -s "${PG_DUMP_FILE}" ]] || backup_die "${TAG}" "PostgreSQL dump is empty"
PG_BYTES="$(backup_file_size "${PG_DUMP_FILE}")"
PG_SHA256="$(backup_sha256_hex "${PG_DUMP_FILE}")"

# --- 2. Garage S3 Media & Metadata Snapshot ---
backup_log "${TAG}" "2/5 Taking crash-consistent Garage metadata snapshot and archiving media..."
docker exec "${GARAGE_CONTAINER}" /garage meta snapshot --all >/dev/null
GARAGE_ARCHIVE="${STAGE_DIR}/garage.tar.gz"

docker run --rm --volumes-from "${GARAGE_CONTAINER}:ro" -v "${STAGE_DIR}:/out" "${HELPER_ALPINE_IMAGE}" sh -eu -c '
  mkdir -p /tmp/gmeta
  for item in /var/lib/garage/meta/*; do
    base="$(basename "$item")"
    case "$base" in
      snapshots|db.sqlite|db.sqlite-wal|db.sqlite-shm) continue ;;
      *) cp -a "$item" /tmp/gmeta/ ;;
    esac
  done
  latest_snap="$(ls -1t /var/lib/garage/meta/snapshots 2>/dev/null | head -n 1 || true)"
  if [ -n "$latest_snap" ] && [ -f "/var/lib/garage/meta/snapshots/$latest_snap" ]; then
    cp -p "/var/lib/garage/meta/snapshots/$latest_snap" /tmp/gmeta/db.sqlite
  elif [ -f /var/lib/garage/meta/db.sqlite ]; then
    echo "WARN: no Garage snapshot found, falling back to live db.sqlite" >&2
    cp -p /var/lib/garage/meta/db.sqlite* /tmp/gmeta/
  else
    echo "ERROR: neither Garage snapshot nor db.sqlite found" >&2
    exit 1
  fi
  mv /tmp/gmeta /tmp/meta
  tar -czf /out/garage.tar.gz -C /tmp meta -C /var/lib/garage data
'
[[ -s "${GARAGE_ARCHIVE}" ]] || backup_die "${TAG}" "Garage archive is empty"
GARAGE_BYTES="$(backup_file_size "${GARAGE_ARCHIVE}")"
GARAGE_SHA256="$(backup_sha256_hex "${GARAGE_ARCHIVE}")"

# Keep Garage internal snapshots folder bounded (keep newest 3)
GARAGE_META_VOL="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/var/lib/garage/meta"}}{{if eq .Type "volume"}}{{.Name}}{{else}}{{.Source}}{{end}}{{end}}{{end}}' "${GARAGE_CONTAINER}" 2>/dev/null || true)"
if [[ -n "${GARAGE_META_VOL}" ]]; then
  docker run --rm -v "${GARAGE_META_VOL}:/meta" "${HELPER_ALPINE_IMAGE}" sh -c \
    'if [ -d /meta/snapshots ]; then cd /meta/snapshots && ls -1t | tail -n +4 | xargs -r rm -f; fi' >/dev/null 2>&1 || true
fi

# --- 3. Production .env & Deploy State ---
backup_log "${TAG}" "3/5 Staging environment config..."
cp "${ENV_FILE}" "${STAGE_DIR}/env.production"
chmod 600 "${STAGE_DIR}/env.production"
ENV_BYTES="$(backup_file_size "${STAGE_DIR}/env.production")"
ENV_SHA256="$(backup_sha256_hex "${STAGE_DIR}/env.production")"

DEPLOY_CURRENT_FILE="${PROJECT_ROOT}/.deploy/current.env"
DEPLOY_ENTRY=""
if [[ -f "${DEPLOY_CURRENT_FILE}" ]]; then
  cp "${DEPLOY_CURRENT_FILE}" "${STAGE_DIR}/deploy-current.env"
  chmod 600 "${STAGE_DIR}/deploy-current.env"
  DEPLOY_BYTES="$(backup_file_size "${STAGE_DIR}/deploy-current.env")"
  DEPLOY_SHA256="$(backup_sha256_hex "${STAGE_DIR}/deploy-current.env")"
  DEPLOY_ENTRY=",
    \"deploy_env\": { \"file\": \"deploy-current.env\", \"bytes\": ${DEPLOY_BYTES}, \"sha256\": \"${DEPLOY_SHA256}\" }"
fi

# --- 4. Manifest & Checksums ---
GIT_COMMIT="$(git -C "${PROJECT_ROOT}" rev-parse --short HEAD 2>/dev/null || echo unknown)"
HOST_NAME="$(hostname -f 2>/dev/null || hostname 2>/dev/null || echo unknown)"
cat > "${STAGE_DIR}/manifest.json" <<EOF
{
  "version": 1,
  "created_at_utc": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "hostname": "$(backup_json_escape "${HOST_NAME}")",
  "git_commit": "$(backup_json_escape "${GIT_COMMIT}")",
  "postgres_db": "$(backup_json_escape "${POSTGRES_DB}")",
  "garage_bucket": "$(backup_json_escape "${GARAGE_S3_BUCKET:-interdispo-media}")",
  "components": {
    "postgres": { "file": "postgres.dump", "bytes": ${PG_BYTES}, "sha256": "${PG_SHA256}" },
    "garage": { "file": "garage.tar.gz", "bytes": ${GARAGE_BYTES}, "sha256": "${GARAGE_SHA256}" },
    "env": { "file": "env.production", "bytes": ${ENV_BYTES}, "sha256": "${ENV_SHA256}" }${DEPLOY_ENTRY}
  }
}
EOF
SUM_FILES=(postgres.dump garage.tar.gz env.production)
[[ -f "${STAGE_DIR}/deploy-current.env" ]] && SUM_FILES+=(deploy-current.env)
(cd "${STAGE_DIR}" && sha256sum "${SUM_FILES[@]}" > checksums.sha256)

# --- 5. Bundle, Encrypt & Store ---
backup_log "${TAG}" "4/5 Bundling and encrypting backup..."
BUNDLE_TAR="${WORK_DIR}/bundle.tar"
tar -cf "${BUNDLE_TAR}" -C "${STAGE_DIR}" .
rm -rf "${STAGE_DIR}"

BUNDLE_BASE="interdispo-backup-${TIMESTAMP}.tar"
ENCRYPTED_TMP="$(backup_encrypt "${BUNDLE_TAR}" "${WORK_DIR}/${BUNDLE_BASE}" "${TAG}")"
rm -f "${BUNDLE_TAR}"
backup_write_sha256 "${ENCRYPTED_TMP}"

ENCRYPTED_NAME="$(basename "${ENCRYPTED_TMP}")"
HOURLY_DIR="${BACKUP_LOCAL_DIR}/hourly"
DAILY_DIR="${BACKUP_LOCAL_DIR}/daily"
mkdir -p "${HOURLY_DIR}" "${DAILY_DIR}"
chmod 750 "${BACKUP_LOCAL_DIR}" "${HOURLY_DIR}" "${DAILY_DIR}"

backup_log "${TAG}" "5/5 Storing locally in ${HOURLY_DIR}/${ENCRYPTED_NAME}..."
mv "${ENCRYPTED_TMP}" "${HOURLY_DIR}/${ENCRYPTED_NAME}"
mv "${ENCRYPTED_TMP}.sha256" "${HOURLY_DIR}/${ENCRYPTED_NAME}.sha256"
chmod 640 "${HOURLY_DIR}/${ENCRYPTED_NAME}" "${HOURLY_DIR}/${ENCRYPTED_NAME}.sha256"
printf '%s\n' "hourly/${ENCRYPTED_NAME}" > "${BACKUP_LOCAL_DIR}/latest.txt"

IS_DAILY="false"
if [[ "${HOUR_UTC}" == "00" || "${FORCE_DAILY_CLI}" == "true" || "${FORCE_DAILY_BACKUP:-false}" == "true" ]]; then
  IS_DAILY="true"
  backup_log "${TAG}" "Promoting snapshot to ${DAILY_DIR}/${ENCRYPTED_NAME}..."
  cp -p "${HOURLY_DIR}/${ENCRYPTED_NAME}" "${DAILY_DIR}/${ENCRYPTED_NAME}"
  cp -p "${HOURLY_DIR}/${ENCRYPTED_NAME}.sha256" "${DAILY_DIR}/${ENCRYPTED_NAME}.sha256"
  chmod 640 "${DAILY_DIR}/${ENCRYPTED_NAME}" "${DAILY_DIR}/${ENCRYPTED_NAME}.sha256"
fi

backup_prune_local_dir "${HOURLY_DIR}" "${RETENTION_HOURLY_DAYS}" "${TAG}"
backup_prune_local_dir "${DAILY_DIR}" "${RETENTION_DAILY_DAYS}" "${TAG}"

# --- Optional R2 Off-Site Upload ---
if [[ "${BACKUP_R2_ENABLED}" == "true" ]]; then
  command -v aws >/dev/null 2>&1 || backup_die "${TAG}" "BACKUP_R2_ENABLED=true but 'aws' CLI is not installed"
  : "${R2_ENDPOINT_URL:?R2_ENDPOINT_URL is required when BACKUP_R2_ENABLED=true}"
  : "${R2_BACKUP_ACCESS_KEY_ID:?R2_BACKUP_ACCESS_KEY_ID is required}"
  : "${R2_BACKUP_SECRET_ACCESS_KEY:?R2_BACKUP_SECRET_ACCESS_KEY is required}"
  R2_BUCKET="${R2_BACKUP_BUCKET:-interdispo-db-backups}"

  export AWS_ACCESS_KEY_ID="${R2_BACKUP_ACCESS_KEY_ID}"
  export AWS_SECRET_ACCESS_KEY="${R2_BACKUP_SECRET_ACCESS_KEY}"
  export AWS_DEFAULT_REGION="auto"

  backup_log "${TAG}" "Uploading to s3://${R2_BUCKET}/full/hourly/${ENCRYPTED_NAME}..."
  aws s3 cp "${HOURLY_DIR}/${ENCRYPTED_NAME}" "s3://${R2_BUCKET}/full/hourly/${ENCRYPTED_NAME}" \
    --endpoint-url "${R2_ENDPOINT_URL}" --only-show-errors
  aws s3 cp "${HOURLY_DIR}/${ENCRYPTED_NAME}.sha256" "s3://${R2_BUCKET}/full/hourly/${ENCRYPTED_NAME}.sha256" \
    --endpoint-url "${R2_ENDPOINT_URL}" --only-show-errors
  if [[ "${IS_DAILY}" == "true" ]]; then
    aws s3 cp "${DAILY_DIR}/${ENCRYPTED_NAME}" "s3://${R2_BUCKET}/full/daily/${ENCRYPTED_NAME}" \
      --endpoint-url "${R2_ENDPOINT_URL}" --only-show-errors
    aws s3 cp "${DAILY_DIR}/${ENCRYPTED_NAME}.sha256" "s3://${R2_BUCKET}/full/daily/${ENCRYPTED_NAME}.sha256" \
      --endpoint-url "${R2_ENDPOINT_URL}" --only-show-errors
  fi
fi

FINAL_SIZE="$(du -h "${HOURLY_DIR}/${ENCRYPTED_NAME}" | awk '{print $1}')"
backup_log "${TAG}" "DONE: ${HOURLY_DIR}/${ENCRYPTED_NAME} (${FINAL_SIZE})"
if [[ "${BACKUP_NOTIFY_ON_SUCCESS:-false}" == "true" ]]; then
  backup_notify_telegram "OK" "Interdispo Backup Selesai" "Bundle: ${ENCRYPTED_NAME} (${FINAL_SIZE}) | DB=${POSTGRES_DB}"
fi
