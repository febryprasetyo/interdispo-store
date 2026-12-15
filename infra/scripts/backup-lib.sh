#!/usr/bin/env bash
# Shared helper functions for Interdispo encrypted backup, restore, and sync scripts.
# Sourced by backup-full.sh, restore-full.sh, sync-backup-from-vps.sh, and install-backup-cron.sh.

backup_log() {
  local tag="$1"
  shift
  printf '[%s] [%s] %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${tag}" "$*" >&2
}

backup_die() {
  local tag="$1"
  shift
  backup_log "${tag}" "ERROR: $*"
  exit 1
}

backup_load_env() {
  local env_file="$1"
  if [[ -f "${env_file}" ]]; then
    set -a
    # shellcheck disable=SC1090
    source "${env_file}"
    set +a
  fi
}

backup_file_size() {
  local file="$1"
  if stat -c%s "${file}" >/dev/null 2>&1; then
    stat -c%s "${file}"
  else
    wc -c < "${file}" | tr -d '[:space:]'
  fi
}

backup_sha256_hex() {
  local file="$1"
  sha256sum "${file}" | awk '{print $1}'
}

backup_write_sha256() {
  local file="$1"
  local dir base
  dir="$(dirname "${file}")"
  base="$(basename "${file}")"
  (cd "${dir}" && sha256sum "${base}" > "${base}.sha256")
}

backup_verify_sha256() {
  local file="$1"
  local tag="${2:-backup}"
  local dir base
  dir="$(dirname "${file}")"
  base="$(basename "${file}")"
  if [[ ! -f "${file}.sha256" ]]; then
    backup_log "${tag}" "WARNING: missing checksum sidecar '${file}.sha256'"
    return 2
  fi
  (cd "${dir}" && sha256sum --check --quiet "${base}.sha256")
}

backup_json_escape() {
  local s="$1"
  s="${s//\\/\\\\}"
  s="${s//\"/\\\"}"
  s="${s//$'\n'/\\n}"
  s="${s//$'\r'/}"
  printf '%s' "${s}"
}

# Encrypts <input_file> to <output_base>.age (preferred) or <output_base>.gpg.
# Prints the resulting encrypted file path to stdout. Logs go to stderr.
backup_encrypt() {
  local input_file="$1"
  local output_base="$2"
  local tag="${3:-backup-encrypt}"
  local out_file=""

  if [[ -n "${BACKUP_AGE_RECIPIENT:-}" ]]; then
    command -v age >/dev/null 2>&1 || backup_die "${tag}" "'age' CLI is required for BACKUP_AGE_RECIPIENT"
    out_file="${output_base}.age"
    backup_log "${tag}" "Encrypting bundle with age..."
    age --recipient "${BACKUP_AGE_RECIPIENT}" --output "${out_file}" "${input_file}"
  elif [[ -n "${BACKUP_GPG_PASSPHRASE:-}" ]]; then
    command -v gpg >/dev/null 2>&1 || backup_die "${tag}" "'gpg' CLI is required for BACKUP_GPG_PASSPHRASE"
    out_file="${output_base}.gpg"
    backup_log "${tag}" "Encrypting bundle with GPG AES-256..."
    printf '%s' "${BACKUP_GPG_PASSPHRASE}" | gpg \
      --batch --yes --quiet --pinentry-mode loopback \
      --passphrase-fd 0 \
      --symmetric --cipher-algo AES256 \
      --output "${out_file}" "${input_file}"
  else
    backup_die "${tag}" "Set BACKUP_AGE_RECIPIENT or BACKUP_GPG_PASSPHRASE. Unencrypted backups are forbidden."
  fi

  [[ -s "${out_file}" ]] || backup_die "${tag}" "Encrypted file '${out_file}' is empty"
  printf '%s\n' "${out_file}"
}

backup_decrypt() {
  local encrypted_file="$1"
  local output_file="$2"
  local tag="${3:-backup-decrypt}"

  case "${encrypted_file}" in
    *.age)
      command -v age >/dev/null 2>&1 || backup_die "${tag}" "'age' CLI is not installed"
      : "${BACKUP_AGE_IDENTITY:?BACKUP_AGE_IDENTITY (path to age private key) is required}"
      [[ -f "${BACKUP_AGE_IDENTITY}" ]] || backup_die "${tag}" "BACKUP_AGE_IDENTITY not found: ${BACKUP_AGE_IDENTITY}"
      age --decrypt --identity "${BACKUP_AGE_IDENTITY}" --output "${output_file}" "${encrypted_file}"
      ;;
    *.gpg)
      command -v gpg >/dev/null 2>&1 || backup_die "${tag}" "'gpg' CLI is not installed"
      : "${BACKUP_GPG_PASSPHRASE:?BACKUP_GPG_PASSPHRASE is required}"
      printf '%s' "${BACKUP_GPG_PASSPHRASE}" | gpg \
        --batch --yes --quiet --pinentry-mode loopback \
        --passphrase-fd 0 \
        --decrypt --output "${output_file}" "${encrypted_file}"
      ;;
    *)
      backup_die "${tag}" "Unsupported encrypted extension (expected .age or .gpg): ${encrypted_file}"
      ;;
  esac
}

# Prunes interdispo-backup-*.tar.{age,gpg} older than <keep_days> in <dir>,
# while ALWAYS preserving at least the newest 1 bundle so disk/network outages
# never leave a directory completely empty.
backup_prune_local_dir() {
  local dir="$1"
  local keep_days="$2"
  local tag="${3:-backup-prune}"

  if [[ -z "${dir}" || "${dir}" == "/" ]]; then
    backup_die "${tag}" "Refusing to prune unsafe directory '${dir}'"
  fi
  [[ -d "${dir}" ]] || return 0
  [[ "${keep_days}" =~ ^[0-9]+$ ]] || backup_die "${tag}" "Invalid keep_days '${keep_days}'"

  local -a bundles=()
  local f
  while IFS= read -r f; do
    [[ -n "${f}" ]] && bundles+=("${f}")
  done < <(find "${dir}" -maxdepth 1 -type f \( -name 'interdispo-backup-*.tar.age' -o -name 'interdispo-backup-*.tar.gpg' \) | sort -r)

  if (( ${#bundles[@]} <= 1 )); then
    return 0
  fi

  local newest="${bundles[0]}"
  local cutoff_epoch
  cutoff_epoch="$(date -u -d "-${keep_days} days" +%s)"

  local file_epoch
  for f in "${bundles[@]}"; do
    [[ "${f}" == "${newest}" ]] && continue
    file_epoch="$(stat -c%Y "${f}" 2>/dev/null || echo 0)"
    if (( file_epoch > 0 && file_epoch < cutoff_epoch )); then
      backup_log "${tag}" "Pruning expired local backup: $(basename "${f}")"
      rm -f "${f}" "${f}.sha256"
    fi
  done
}

backup_notify_telegram() {
  local status="$1"
  local title="$2"
  local body="$3"
  local token="${OPS_ALERT_TELEGRAM_BOT_TOKEN:-}"
  local chat_id="${OPS_ALERT_TELEGRAM_CHAT_ID:-}"

  [[ -n "${token}" && -n "${chat_id}" ]] || return 0
  command -v curl >/dev/null 2>&1 || return 0

  local host
  host="$(hostname -s 2>/dev/null || echo unknown)"
  local msg="[${status}] ${title} (${host})"$'\n'"${body}"

  curl -fsS -m 10 -X POST \
    "https://api.telegram.org/bot${token}/sendMessage" \
    --data-urlencode "chat_id=${chat_id}" \
    --data-urlencode "text=${msg}" >/dev/null 2>&1 || true
}
