#!/usr/bin/env bash
# Turnkey disaster-recovery restore for bundles created by backup-full.sh.
# Supports integrity verification (--verify-only), partial restore (--only env|postgres|garage),
# and full server recovery (--all).
#
# Usage:
#   restore-full.sh <bundle.tar.age|bundle.tar.gpg> [options]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
# shellcheck source=infra/scripts/backup-lib.sh
source "${SCRIPT_DIR}/backup-lib.sh"

TAG="restore-full"
BUNDLE_FILE=""
VERIFY_ONLY="false"
MODE_ONLY=""
MODE_ALL="false"
ENV_OUT="${ENV_OUT:-${PROJECT_ROOT}/.env}"
COMPOSE_FILE="${COMPOSE_FILE:-${PROJECT_ROOT}/docker-compose.prod.yml}"
TARGET_URL="${RESTORE_TARGET_URL:-}"
TARGET_DB=""
CREATE_DB="false"
SKIP_MIGRATIONS="false"
GARAGE_META_VOL_ARG=""
GARAGE_DATA_VOL_ARG=""
POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-interdispo-postgres}"
GARAGE_CONTAINER="${GARAGE_CONTAINER:-interdispo-garage}"
HELPER_ALPINE_IMAGE="${HELPER_ALPINE_IMAGE:-alpine:3.20}"
PG_CLIENT_IMAGE="${PG_CLIENT_IMAGE:-postgres:16-alpine}"

usage() {
  cat <<'EOF'
Usage: restore-full.sh <bundle.tar.age|bundle.tar.gpg> [options]

Options:
  --verify-only             Verify checksums, decrypt, and inspect manifest without changing anything
  --only <part>             Restore only one part: env | postgres | garage
  --all                     Full DR restore: env -> postgres -> garage -> DB migrations
  --env-out <path>          Destination for restored .env (default: <repo>/.env)
  --compose-file <path>     Compose file for --all (default: docker-compose.prod.yml)
  --target-url <pg-url>     Restore PostgreSQL into a libpq URL instead of docker exec
  --target-db <db>          Target database name when using docker exec
  --create-db               Create target PostgreSQL database if it does not exist
  --garage-meta-vol <name>  Explicit Garage meta Docker volume/path
  --garage-data-vol <name>  Explicit Garage data Docker volume/path
  --skip-migrations         Skip Medusa/custom SQL migration step during --all
  -h, --help                Show this help

Safety env vars:
  RESTORE_INTO_PRODUCTION=1 Required when target DB name ends with '_production'
  RESTORE_ALLOW_NONEMPTY=1  Required when target DB already has tables in schema 'public'
  RESTORE_OVERWRITE_GARAGE=1 Required when target Garage meta volume already contains db.sqlite
EOF
}

[[ $# -ge 1 ]] || { usage; exit 2; }
if [[ "$1" == "-h" || "$1" == "--help" ]]; then
  usage
  exit 0
fi
BUNDLE_FILE="$1"
shift

while [[ $# -gt 0 ]]; do
  case "$1" in
    --verify-only) VERIFY_ONLY="true"; shift ;;
    --only) MODE_ONLY="${2:?--only requires env|postgres|garage}"; shift 2 ;;
    --all) MODE_ALL="true"; shift ;;
    --env-out) ENV_OUT="${2:?--env-out requires a path}"; shift 2 ;;
    --compose-file) COMPOSE_FILE="${2:?--compose-file requires a path}"; shift 2 ;;
    --target-url) TARGET_URL="${2:?--target-url requires a URL}"; shift 2 ;;
    --target-db) TARGET_DB="${2:?--target-db requires a DB name}"; shift 2 ;;
    --create-db) CREATE_DB="true"; shift ;;
    --garage-meta-vol) GARAGE_META_VOL_ARG="${2:?--garage-meta-vol requires a value}"; shift 2 ;;
    --garage-data-vol) GARAGE_DATA_VOL_ARG="${2:?--garage-data-vol requires a value}"; shift 2 ;;
    --skip-migrations) SKIP_MIGRATIONS="true"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) backup_die "${TAG}" "Unknown argument: $1" ;;
  esac
done

[[ -f "${BUNDLE_FILE}" ]] || backup_die "${TAG}" "Bundle not found: ${BUNDLE_FILE}"
if [[ "${VERIFY_ONLY}" == "false" && "${MODE_ALL}" == "false" && -z "${MODE_ONLY}" ]]; then
  backup_die "${TAG}" "Specify one of --verify-only, --only <env|postgres|garage>, or --all"
fi
if [[ -n "${MODE_ONLY}" && ! "${MODE_ONLY}" =~ ^(env|postgres|garage)$ ]]; then
  backup_die "${TAG}" "Invalid --only value '${MODE_ONLY}' (expected env, postgres, or garage)"
fi

WORK_DIR="$(mktemp -d /tmp/interdispo-full-restore.XXXXXX)"
chmod 700 "${WORK_DIR}"
EXTRACT_DIR="${WORK_DIR}/extract"
mkdir -p "${EXTRACT_DIR}"
chmod 700 "${EXTRACT_DIR}"
trap 'rm -rf "${WORK_DIR}"' EXIT

# --- 1. Outer checksum + Decrypt + Inner checksums ---
backup_log "${TAG}" "Verifying outer bundle checksum..."
if backup_verify_sha256 "${BUNDLE_FILE}" "${TAG}"; then
  backup_log "${TAG}" "Outer checksum OK"
fi

BUNDLE_TAR="${WORK_DIR}/bundle.tar"
backup_log "${TAG}" "Decrypting bundle $(basename "${BUNDLE_FILE}")..."
backup_decrypt "${BUNDLE_FILE}" "${BUNDLE_TAR}" "${TAG}"

tar -xf "${BUNDLE_TAR}" -C "${EXTRACT_DIR}"
rm -f "${BUNDLE_TAR}"

[[ -f "${EXTRACT_DIR}/manifest.json" ]] || backup_die "${TAG}" "manifest.json missing inside bundle"
[[ -f "${EXTRACT_DIR}/checksums.sha256" ]] || backup_die "${TAG}" "checksums.sha256 missing inside bundle"
(cd "${EXTRACT_DIR}" && sha256sum --check --quiet checksums.sha256) || backup_die "${TAG}" "Inner component checksum mismatch!"
backup_log "${TAG}" "Inner component checksums OK"
backup_log "${TAG}" "Manifest:"
sed 's/^/  /' "${EXTRACT_DIR}/manifest.json" >&2

if [[ "${VERIFY_ONLY}" == "true" ]]; then
  backup_log "${TAG}" "Verification complete (--verify-only). No changes made."
  exit 0
fi

# --- Helpers for each component ---
restore_env_part() {
  local src="${EXTRACT_DIR}/env.production"
  [[ -f "${src}" ]] || backup_die "${TAG}" "env.production missing in bundle"
  mkdir -p "$(dirname "${ENV_OUT}")"
  if [[ -f "${ENV_OUT}" ]]; then
    local bak="${ENV_OUT}.pre-restore.$(date -u +%Y%m%dT%H%M%SZ)"
    cp -p "${ENV_OUT}" "${bak}"
    chmod 600 "${bak}"
    backup_log "${TAG}" "Backed up existing env file to ${bak}"
  fi
  cp "${src}" "${ENV_OUT}"
  chmod 600 "${ENV_OUT}"
  backup_log "${TAG}" "Restored env file to ${ENV_OUT} (mode 600)"

  if [[ -f "${EXTRACT_DIR}/deploy-current.env" && "${MODE_ALL}" == "true" ]]; then
    mkdir -p "${PROJECT_ROOT}/.deploy"
    cp "${EXTRACT_DIR}/deploy-current.env" "${PROJECT_ROOT}/.deploy/current.env"
    chmod 600 "${PROJECT_ROOT}/.deploy/current.env"
    backup_log "${TAG}" "Restored .deploy/current.env"
  fi
}

pg_host_or_docker_tool() {
  local tool="$1"
  shift
  local host_pg_major
  host_pg_major="$(pg_restore --version 2>/dev/null | grep -oE '[0-9]+' | head -1 || true)"
  if [[ -n "${host_pg_major}" && "${host_pg_major}" -ge 16 ]]; then
    "${tool}" "$@"
  else
    docker run --rm -i --network host -v "${EXTRACT_DIR}:${EXTRACT_DIR}" "${PG_CLIENT_IMAGE}" "${tool}" "$@"
  fi
}

restore_postgres_part() {
  local dump_file="${EXTRACT_DIR}/postgres.dump"
  [[ -s "${dump_file}" ]] || backup_die "${TAG}" "postgres.dump missing or empty in bundle"

  if [[ -n "${TARGET_URL}" ]]; then
    local db_name="${TARGET_URL##*/}"
    db_name="${db_name%%\?*}"
    if [[ "${db_name}" == *_production && "${RESTORE_INTO_PRODUCTION:-}" != "1" ]]; then
      backup_log "${TAG}" "ERROR: refusing to restore into '${db_name}' without RESTORE_INTO_PRODUCTION=1"
      exit 3
    fi
    local tables
    tables="$(pg_host_or_docker_tool psql "${TARGET_URL}" -Atc "select count(*) from information_schema.tables where table_schema='public'")"
    if [[ "${tables}" != "0" && "${RESTORE_ALLOW_NONEMPTY:-}" != "1" ]]; then
      backup_log "${TAG}" "ERROR: target '${db_name}' already has ${tables} tables (set RESTORE_ALLOW_NONEMPTY=1 or use an empty DB)"
      exit 3
    fi
    backup_log "${TAG}" "Restoring PostgreSQL via target URL into '${db_name}'..."
    pg_host_or_docker_tool pg_restore --dbname="${TARGET_URL}" --no-owner --no-privileges --exit-on-error "${dump_file}"
    local restored_tables
    restored_tables="$(pg_host_or_docker_tool psql "${TARGET_URL}" -Atc "select count(*) from information_schema.tables where table_schema='public'")"
    backup_log "${TAG}" "PostgreSQL restore complete: ${restored_tables} tables in '${db_name}'"
    return 0
  fi

  local pg_user="${POSTGRES_USER:-}"
  local pg_db="${TARGET_DB:-${POSTGRES_DB:-}}"
  [[ -n "${pg_user}" && -n "${pg_db}" ]] || backup_die "${TAG}" "POSTGRES_USER and POSTGRES_DB (or --target-db) are required"

  if [[ "${pg_db}" == *_production && "${RESTORE_INTO_PRODUCTION:-}" != "1" ]]; then
    backup_log "${TAG}" "ERROR: refusing to restore into '${pg_db}' without RESTORE_INTO_PRODUCTION=1"
    exit 3
  fi

  local db_exists
  db_exists="$(docker exec "${POSTGRES_CONTAINER}" psql -U "${pg_user}" -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname='${pg_db}'")"
  if [[ "${db_exists}" != "1" ]]; then
    if [[ "${CREATE_DB}" == "true" ]]; then
      backup_log "${TAG}" "Creating database '${pg_db}' in ${POSTGRES_CONTAINER}..."
      docker exec "${POSTGRES_CONTAINER}" createdb -U "${pg_user}" "${pg_db}"
    else
      backup_die "${TAG}" "Database '${pg_db}' does not exist (pass --create-db to create it)"
    fi
  fi

  local tables
  tables="$(docker exec "${POSTGRES_CONTAINER}" psql -U "${pg_user}" -d "${pg_db}" -Atc "select count(*) from information_schema.tables where table_schema='public'")"
  if [[ "${tables}" != "0" && "${RESTORE_ALLOW_NONEMPTY:-}" != "1" ]]; then
    backup_log "${TAG}" "ERROR: target '${pg_db}' already has ${tables} tables (set RESTORE_ALLOW_NONEMPTY=1 or use an empty DB)"
    exit 3
  fi

  backup_log "${TAG}" "Restoring PostgreSQL into '${pg_db}' via ${POSTGRES_CONTAINER}..."
  docker exec -i "${POSTGRES_CONTAINER}" pg_restore \
    -U "${pg_user}" -d "${pg_db}" --no-owner --no-privileges --exit-on-error < "${dump_file}"
  local restored_tables
  restored_tables="$(docker exec "${POSTGRES_CONTAINER}" psql -U "${pg_user}" -d "${pg_db}" -Atc "select count(*) from information_schema.tables where table_schema='public'")"
  backup_log "${TAG}" "PostgreSQL restore complete: ${restored_tables} tables in '${pg_db}'"
}

resolve_garage_mount() {
  local dest="$1"
  docker inspect -f "{{range .Mounts}}{{if eq .Destination \"${dest}\"}}{{if eq .Type \"volume\"}}{{.Name}}{{else}}{{.Source}}{{end}}{{end}}{{end}}" "${GARAGE_CONTAINER}" 2>/dev/null || true
}

restore_garage_part() {
  local archive="${EXTRACT_DIR}/garage.tar.gz"
  [[ -s "${archive}" ]] || backup_die "${TAG}" "garage.tar.gz missing or empty in bundle"

  local meta_vol="${GARAGE_META_VOL_ARG:-$(resolve_garage_mount "/var/lib/garage/meta")}"
  local data_vol="${GARAGE_DATA_VOL_ARG:-$(resolve_garage_mount "/var/lib/garage/data")}"
  [[ -n "${meta_vol}" && -n "${data_vol}" ]] || backup_die "${TAG}" "Could not resolve Garage volumes from '${GARAGE_CONTAINER}'. Pass --garage-meta-vol and --garage-data-vol."

  local has_existing
  has_existing="$(docker run --rm -v "${meta_vol}:/meta:ro" "${HELPER_ALPINE_IMAGE}" sh -c 'test -f /meta/db.sqlite && echo yes || echo no')"
  if [[ "${has_existing}" == "yes" && "${RESTORE_OVERWRITE_GARAGE:-}" != "1" ]]; then
    backup_log "${TAG}" "ERROR: target Garage meta '${meta_vol}' already contains db.sqlite (set RESTORE_OVERWRITE_GARAGE=1 to overwrite)"
    exit 3
  fi

  local was_running="false"
  if docker inspect -f '{{.State.Running}}' "${GARAGE_CONTAINER}" 2>/dev/null | grep -qx 'true'; then
    was_running="true"
    backup_log "${TAG}" "Stopping ${GARAGE_CONTAINER} before replacing volumes..."
    docker stop "${GARAGE_CONTAINER}" >/dev/null
  fi

  backup_log "${TAG}" "Restoring Garage meta (${meta_vol}) and data (${data_vol})..."
  docker run --rm -v "${meta_vol}:/meta" -v "${data_vol}:/data" -v "${EXTRACT_DIR}:/in:ro" "${HELPER_ALPINE_IMAGE}" sh -eu -c '
    rm -rf /meta/* /meta/.[!.]* 2>/dev/null || true
    rm -rf /data/* /data/.[!.]* 2>/dev/null || true
    mkdir -p /tmp/gextract
    tar -xzf /in/garage.tar.gz -C /tmp/gextract
    cp -a /tmp/gextract/meta/. /meta/
    cp -a /tmp/gextract/data/. /data/
  '

  backup_log "${TAG}" "Starting ${GARAGE_CONTAINER}..."
  docker start "${GARAGE_CONTAINER}" >/dev/null
  for _ in $(seq 1 30); do
    if docker exec "${GARAGE_CONTAINER}" /garage status >/dev/null 2>&1; then
      break
    fi
    sleep 1
  done

  backup_log "${TAG}" "Running Garage repair (tables + blocks)..."
  docker exec "${GARAGE_CONTAINER}" /garage repair -a --yes tables >/dev/null
  docker exec "${GARAGE_CONTAINER}" /garage repair -a --yes blocks >/dev/null
  backup_log "${TAG}" "Garage restore complete (was_running=${was_running})"
}

# --- Execute requested mode ---
if [[ "${MODE_ONLY}" == "env" ]]; then
  restore_env_part
elif [[ "${MODE_ONLY}" == "postgres" ]]; then
  [[ -f "${ENV_OUT}" ]] && backup_load_env "${ENV_OUT}"
  restore_postgres_part
elif [[ "${MODE_ONLY}" == "garage" ]]; then
  restore_garage_part
elif [[ "${MODE_ALL}" == "true" ]]; then
  CREATE_DB="true"
  restore_env_part
  backup_load_env "${ENV_OUT}"
  backup_log "${TAG}" "Ensuring postgres and garage containers exist via ${COMPOSE_FILE}..."
  docker compose -f "${COMPOSE_FILE}" up -d postgres garage
  for _ in $(seq 1 30); do
    docker exec "${POSTGRES_CONTAINER}" pg_isready -U "${POSTGRES_USER}" >/dev/null 2>&1 && break
    sleep 1
  done
  restore_postgres_part
  restore_garage_part
  if [[ "${SKIP_MIGRATIONS}" != "true" ]]; then
    backup_log "${TAG}" "Running idempotent custom SQL migrations..."
    docker compose -f "${COMPOSE_FILE}" run --rm --no-deps medusa-server-1 node src/migrations/run-migrations.js
  fi
  backup_log "${TAG}" "FULL RESTORE COMPLETE. Start remaining services with:"
  backup_log "${TAG}" "  docker compose -f ${COMPOSE_FILE} up -d"
fi
