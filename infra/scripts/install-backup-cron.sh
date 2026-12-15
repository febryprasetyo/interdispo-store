#!/usr/bin/env bash
# Idempotent cron installer for Interdispo hybrid backup (VPS) and pull-sync (Dev).
# Writes only a tagged block (# BEGIN ... / # END ...) so existing crontab entries stay intact.
#
# Usage:
#   install-backup-cron.sh --mode vps [--schedule "0 */6 * * *"] [--generate-age-key] [--dry-run] [--uninstall]
#   install-backup-cron.sh --mode dev-sync [--schedule "25 */6 * * *"] [--dry-run] [--uninstall]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
# shellcheck source=infra/scripts/backup-lib.sh
source "${SCRIPT_DIR}/backup-lib.sh"

TAG="install-backup-cron"
MODE=""
SCHEDULE=""
ENV_FILE="${ENV_FILE:-${PROJECT_ROOT}/.env}"
GENERATE_AGE_KEY="false"
DRY_RUN="false"
UNINSTALL="false"
LOG_DIR="${BACKUP_LOG_DIR:-${HOME}/logs}"

usage() {
  cat <<'EOF'
Usage: install-backup-cron.sh --mode <vps|dev-sync> [options]

Options:
  --mode <vps|dev-sync>  Target host role
  --schedule "<cron>"    Cron expression (default: "0 */6 * * *" for vps, "25 */6 * * *" for dev-sync)
  --env-file <path>      Path to .env file (default: <repo>/.env)
  --generate-age-key     (vps only) Generate an age keypair, store public key in .env, print private key once
  --dry-run              Print target crontab changes without modifying crontab or host files
  --uninstall            Remove only the tagged cron block for the selected mode
  -h, --help             Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="${2:?--mode requires vps or dev-sync}"; shift 2 ;;
    --schedule) SCHEDULE="${2:?--schedule requires a cron string}"; shift 2 ;;
    --env-file) ENV_FILE="${2:?--env-file requires a path}"; shift 2 ;;
    --generate-age-key) GENERATE_AGE_KEY="true"; shift ;;
    --dry-run) DRY_RUN="true"; shift ;;
    --uninstall) UNINSTALL="true"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) backup_die "${TAG}" "Unknown argument: $1" ;;
  esac
done

[[ "${MODE}" == "vps" || "${MODE}" == "dev-sync" ]] || backup_die "${TAG}" "Pass --mode vps or --mode dev-sync"

if [[ -z "${SCHEDULE}" ]]; then
  if [[ "${MODE}" == "vps" ]]; then
    SCHEDULE="0 */6 * * *"
  else
    SCHEDULE="25 */6 * * *"
  fi
fi

BEGIN_MARK="# BEGIN interdispo-backup-${MODE}"
END_MARK="# END interdispo-backup-${MODE}"

strip_block() {
  awk -v b="${BEGIN_MARK}" -v e="${END_MARK}" '
    $0 == b { skip=1; next }
    $0 == e { skip=0; next }
    !skip { print }
  '
}

existing_cron="$(crontab -l 2>/dev/null || true)"
cleaned_cron="$(printf '%s\n' "${existing_cron}" | strip_block)"

if [[ "${UNINSTALL}" == "true" ]]; then
  if [[ "${DRY_RUN}" == "true" ]]; then
    backup_log "${TAG}" "[dry-run] Would remove ${BEGIN_MARK} block from crontab."
    exit 0
  fi
  printf '%s\n' "${cleaned_cron}" | sed '/./,$!d' | crontab -
  backup_log "${TAG}" "Removed cron block for mode '${MODE}'."
  exit 0
fi

backup_load_env "${ENV_FILE}"

if [[ "${MODE}" == "vps" ]]; then
  for bin in docker tar sha256sum flock; do
    command -v "${bin}" >/dev/null 2>&1 || backup_die "${TAG}" "Missing required command: ${bin}"
  done
  if [[ "${GENERATE_AGE_KEY}" == "true" ]]; then
    command -v age-keygen >/dev/null 2>&1 || backup_die "${TAG}" "'age-keygen' is not installed (apt install age)"
    if [[ "${DRY_RUN}" == "true" ]]; then
      backup_log "${TAG}" "[dry-run] Would generate age keypair and write BACKUP_AGE_RECIPIENT to ${ENV_FILE}"
    else
      [[ -f "${ENV_FILE}" ]] || backup_die "${TAG}" "Cannot write BACKUP_AGE_RECIPIENT: ${ENV_FILE} does not exist"
      key_out="$(age-keygen 2>/dev/null)"
      pub_key="$(printf '%s\n' "${key_out}" | awk '/^# public key:/ {print $4}')"
      priv_key="$(printf '%s\n' "${key_out}" | awk '/^AGE-SECRET-KEY-/ {print $1}')"
      [[ -n "${pub_key}" && -n "${priv_key}" ]] || backup_die "${TAG}" "Failed to parse age-keygen output"
      if grep -q '^BACKUP_AGE_RECIPIENT=' "${ENV_FILE}"; then
        sed -i "s|^BACKUP_AGE_RECIPIENT=.*|BACKUP_AGE_RECIPIENT=${pub_key}|" "${ENV_FILE}"
      else
        printf '\nBACKUP_AGE_RECIPIENT=%s\n' "${pub_key}" >> "${ENV_FILE}"
      fi
      BACKUP_AGE_RECIPIENT="${pub_key}"
      printf '\n================ SAVE THIS PRIVATE KEY OFFLINE ================\n' >&2
      printf '%s\n' "${priv_key}" >&2
      printf 'Public key stored in %s as BACKUP_AGE_RECIPIENT=%s\n' "${ENV_FILE}" "${pub_key}" >&2
      printf 'NEVER store the AGE-SECRET-KEY on the VPS!\n' >&2
      printf '==============================================================\n\n' >&2
    fi
  fi

  if [[ "${DRY_RUN}" != "true" ]]; then
    [[ -f "${ENV_FILE}" ]] || backup_die "${TAG}" "Env file not found: ${ENV_FILE}"
    if [[ -z "${BACKUP_AGE_RECIPIENT:-}" && -z "${BACKUP_GPG_PASSPHRASE:-}" ]]; then
      backup_die "${TAG}" "Set BACKUP_AGE_RECIPIENT or BACKUP_GPG_PASSPHRASE in ${ENV_FILE} (or pass --generate-age-key)"
    fi
    target_dir="${BACKUP_LOCAL_DIR:-${HOME}/backups/interdispo}"
    mkdir -p "${target_dir}/hourly" "${target_dir}/daily" "${LOG_DIR}"
    chmod 750 "${target_dir}" "${target_dir}/hourly" "${target_dir}/daily"
  fi

  CRON_CMD="/usr/bin/flock -n /tmp/interdispo-backup-vps.lock ${PROJECT_ROOT}/infra/scripts/backup-full.sh --env-file ${ENV_FILE} >> ${LOG_DIR}/interdispo-backup.log 2>&1"
else
  for bin in rsync ssh sha256sum flock; do
    command -v "${bin}" >/dev/null 2>&1 || backup_die "${TAG}" "Missing required command: ${bin}"
  done
  if [[ "${DRY_RUN}" != "true" ]]; then
    vps_host="${BACKUP_VPS_HOST:-202.155.13.84}"
    vps_port="${BACKUP_VPS_PORT:-53749}"
    vps_user="${BACKUP_VPS_USER:-interdispo}"
    ssh_args=(-p "${vps_port}" -o BatchMode=yes -o ConnectTimeout=10)
    [[ -n "${BACKUP_VPS_SSH_KEY:-}" ]] && ssh_args+=(-i "${BACKUP_VPS_SSH_KEY}")
    backup_log "${TAG}" "Testing non-interactive SSH to ${vps_user}@${vps_host}:${vps_port}..."
    ssh "${ssh_args[@]}" "${vps_user}@${vps_host}" "true" || backup_die "${TAG}" "SSH connectivity test failed (ensure SSH key is authorized)"
    mirror_dir="${BACKUP_MIRROR_DIR:-${HOME}/backups/interdispo-prod-mirror}"
    mkdir -p "${mirror_dir}/hourly" "${mirror_dir}/daily" "${LOG_DIR}"
    chmod 750 "${mirror_dir}" "${mirror_dir}/hourly" "${mirror_dir}/daily"
  fi

  CRON_CMD="/usr/bin/flock -n /tmp/interdispo-backup-dev-sync.lock ${PROJECT_ROOT}/infra/scripts/sync-backup-from-vps.sh --env-file ${ENV_FILE} >> ${LOG_DIR}/interdispo-backup-sync.log 2>&1"
fi

NEW_BLOCK="${BEGIN_MARK}
${SCHEDULE} ${CRON_CMD}
${END_MARK}"

if [[ "${DRY_RUN}" == "true" ]]; then
  backup_log "${TAG}" "[dry-run] Cron block to install for mode '${MODE}':"
  printf '%s\n' "${NEW_BLOCK}"
  exit 0
fi

{
  [[ -n "${cleaned_cron}" ]] && printf '%s\n' "${cleaned_cron}"
  printf '%s\n' "${NEW_BLOCK}"
} | crontab -

backup_log "${TAG}" "Installed cron block for mode '${MODE}' (${SCHEDULE})."
