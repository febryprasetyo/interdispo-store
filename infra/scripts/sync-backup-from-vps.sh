#!/usr/bin/env bash
# Zero-trust off-site pull-sync from VPS Production to Dev server via SSH + rsync.
# Runs WITHOUT --delete so accidental wipe or corruption on VPS cannot wipe Dev mirror.
#
# Usage:
#   sync-backup-from-vps.sh [--env-file <path>] [--source-local <dir>] [--dry-run] [--help]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
# shellcheck source=infra/scripts/backup-lib.sh
source "${SCRIPT_DIR}/backup-lib.sh"

TAG="backup-sync"
ARG_ENV_FILE=""
SOURCE_LOCAL=""
DRY_RUN="false"

usage() {
  cat <<'EOF'
Usage: sync-backup-from-vps.sh [options]

Options:
  --env-file <path>      Path to .env file (default: <repo>/.env)
  --source-local <dir>   Sync from a local directory instead of SSH (for testing)
  --dry-run              Preview rsync transfer without writing files
  -h, --help             Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file) ARG_ENV_FILE="${2:?--env-file requires a path}"; shift 2 ;;
    --source-local) SOURCE_LOCAL="${2:?--source-local requires a path}"; shift 2 ;;
    --dry-run) DRY_RUN="true"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) backup_die "${TAG}" "Unknown argument: $1" ;;
  esac
done

ENV_FILE="${ARG_ENV_FILE:-${ENV_FILE:-${PROJECT_ROOT}/.env}}"
backup_load_env "${ENV_FILE}"

BACKUP_VPS_HOST="${BACKUP_VPS_HOST:-202.155.13.84}"
BACKUP_VPS_PORT="${BACKUP_VPS_PORT:-53749}"
BACKUP_VPS_USER="${BACKUP_VPS_USER:-interdispo}"
BACKUP_VPS_DIR="${BACKUP_VPS_DIR:-/home/interdispo/backups/interdispo}"
BACKUP_VPS_SSH_KEY="${BACKUP_VPS_SSH_KEY:-}"
BACKUP_MIRROR_DIR="${BACKUP_MIRROR_DIR:-${HOME}/backups/interdispo-prod-mirror}"
MIRROR_HOURLY_DAYS="${BACKUP_MIRROR_RETENTION_HOURLY_DAYS:-14}"
MIRROR_DAILY_DAYS="${BACKUP_MIRROR_RETENTION_DAILY_DAYS:-60}"

command -v rsync >/dev/null 2>&1 || backup_die "${TAG}" "'rsync' is not installed"

if [[ "${DRY_RUN}" != "true" ]]; then
  mkdir -p "${BACKUP_MIRROR_DIR}/hourly" "${BACKUP_MIRROR_DIR}/daily"
  chmod 750 "${BACKUP_MIRROR_DIR}" "${BACKUP_MIRROR_DIR}/hourly" "${BACKUP_MIRROR_DIR}/daily"
fi

RSYNC_OPTS=(-az --partial --checksum --itemize-changes)
[[ "${DRY_RUN}" == "true" ]] && RSYNC_OPTS+=(--dry-run)

if [[ -n "${SOURCE_LOCAL}" ]]; then
  [[ -d "${SOURCE_LOCAL}" ]] || backup_die "${TAG}" "Local source dir not found: ${SOURCE_LOCAL}"
  backup_log "${TAG}" "Syncing from local source '${SOURCE_LOCAL}' -> '${BACKUP_MIRROR_DIR}'..."
  rsync "${RSYNC_OPTS[@]}" \
    --include='hourly/' --include='hourly/*' \
    --include='daily/' --include='daily/*' \
    --include='latest.txt' --exclude='*' \
    "${SOURCE_LOCAL%/}/" "${BACKUP_MIRROR_DIR%/}/"
else
  command -v ssh >/dev/null 2>&1 || backup_die "${TAG}" "'ssh' is not installed"
  SSH_CMD="ssh -p ${BACKUP_VPS_PORT} -o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=30"
  if [[ -n "${BACKUP_VPS_SSH_KEY}" ]]; then
    [[ -f "${BACKUP_VPS_SSH_KEY}" ]] || backup_die "${TAG}" "SSH key not found: ${BACKUP_VPS_SSH_KEY}"
    SSH_CMD="${SSH_CMD} -i ${BACKUP_VPS_SSH_KEY}"
  fi
  REMOTE="${BACKUP_VPS_USER}@${BACKUP_VPS_HOST}:${BACKUP_VPS_DIR%/}/"
  backup_log "${TAG}" "Pull-syncing from ${REMOTE} (port ${BACKUP_VPS_PORT}) -> ${BACKUP_MIRROR_DIR}..."
  if ! rsync "${RSYNC_OPTS[@]}" -e "${SSH_CMD}" \
    --include='hourly/' --include='hourly/*' \
    --include='daily/' --include='daily/*' \
    --include='latest.txt' --exclude='*' \
    "${REMOTE}" "${BACKUP_MIRROR_DIR%/}/"; then
    backup_notify_telegram "FAIL" "Interdispo Sync Backup Gagal" "Gagal pull rsync dari ${BACKUP_VPS_HOST}:${BACKUP_VPS_PORT}."
    exit 1
  fi
fi

if [[ "${DRY_RUN}" == "true" ]]; then
  backup_log "${TAG}" "Dry-run complete."
  exit 0
fi

# Verify SHA-256 checksums on synced bundles
verified=0
failed=0
while IFS= read -r bundle; do
  [[ -n "${bundle}" ]] || continue
  if backup_verify_sha256 "${bundle}" "${TAG}"; then
    verified=$((verified + 1))
  else
    rc=$?
    if [[ "${rc}" -eq 1 ]]; then
      backup_log "${TAG}" "ERROR: checksum mismatch on synced bundle: ${bundle}"
      failed=$((failed + 1))
    fi
  fi
done < <(find "${BACKUP_MIRROR_DIR}/hourly" "${BACKUP_MIRROR_DIR}/daily" -maxdepth 1 -type f \( -name 'interdispo-backup-*.tar.age' -o -name 'interdispo-backup-*.tar.gpg' \) | sort)

if (( failed > 0 )); then
  backup_notify_telegram "FAIL" "Interdispo Sync Checksum Gagal" "${failed} file backup gagal verifikasi SHA-256 di mirror Dev."
  backup_die "${TAG}" "${failed} synced bundle(s) failed SHA-256 verification!"
fi

backup_prune_local_dir "${BACKUP_MIRROR_DIR}/hourly" "${MIRROR_HOURLY_DAYS}" "${TAG}"
backup_prune_local_dir "${BACKUP_MIRROR_DIR}/daily" "${MIRROR_DAILY_DAYS}" "${TAG}"

LATEST_REF="(none)"
[[ -f "${BACKUP_MIRROR_DIR}/latest.txt" ]] && LATEST_REF="$(head -n 1 "${BACKUP_MIRROR_DIR}/latest.txt")"
backup_log "${TAG}" "Sync complete: ${verified} bundle(s) verified OK | latest=${LATEST_REF}"
