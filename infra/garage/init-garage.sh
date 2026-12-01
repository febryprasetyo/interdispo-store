#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
ENV_FILE="${REPO_ROOT}/.env"

CONTAINER_NAME="${GARAGE_CONTAINER_NAME:-interdispo-garage}"
KEY_NAME="${GARAGE_KEY_NAME:-interdispo-app}"
BUCKET_NAME="${GARAGE_S3_BUCKET:-interdispo-media}"

garage_cmd() {
  docker exec "${CONTAINER_NAME}" /garage "$@"
}

echo "[garage-init] Waiting for ${CONTAINER_NAME} to become ready..."
for i in $(seq 1 30); do
  if garage_cmd status >/dev/null 2>&1; then
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "[garage-init] ERROR: ${CONTAINER_NAME} did not become ready in time." >&2
    exit 1
  fi
  sleep 1
done

echo "[garage-init] Checking cluster layout..."
LAYOUT_SHOW="$(garage_cmd layout show)"
if echo "${LAYOUT_SHOW}" | grep -q "No nodes currently have a role in the cluster."; then
  NODE_ID="$(garage_cmd status | awk '/^[0-9a-f]{16,}/ {print $1; exit}')"
  if [ -z "${NODE_ID}" ]; then
    echo "[garage-init] ERROR: Could not determine Garage node ID." >&2
    exit 1
  fi
  echo "[garage-init] Assigning layout to node ${NODE_ID}..."
  garage_cmd layout assign -z dc1 -c 1G "${NODE_ID}"
  garage_cmd layout apply --version 1
else
  echo "[garage-init] Layout already configured."
fi

echo "[garage-init] Ensuring API key '${KEY_NAME}' exists..."
if garage_cmd key info "${KEY_NAME}" >/dev/null 2>&1; then
  KEY_INFO="$(garage_cmd key info --show-secret "${KEY_NAME}")"
else
  KEY_INFO="$(garage_cmd key create "${KEY_NAME}")"
fi

ACCESS_KEY="$(echo "${KEY_INFO}" | awk -F':' '/Key ID:/ {gsub(/^[[:space:]]+|[[:space:]]+$/, "", $2); print $2; exit}')"
SECRET_KEY="$(echo "${KEY_INFO}" | awk -F':' '/Secret key:/ {gsub(/^[[:space:]]+|[[:space:]]+$/, "", $2); print $2; exit}')"

if [ -z "${ACCESS_KEY}" ] || [ -z "${SECRET_KEY}" ]; then
  echo "[garage-init] ERROR: Failed to parse access/secret key from Garage output:" >&2
  echo "${KEY_INFO}" >&2
  exit 1
fi

echo "[garage-init] Ensuring bucket '${BUCKET_NAME}' exists..."
if ! garage_cmd bucket info "${BUCKET_NAME}" >/dev/null 2>&1; then
  garage_cmd bucket create "${BUCKET_NAME}"
fi

echo "[garage-init] Granting read/write/owner on '${BUCKET_NAME}' to '${KEY_NAME}'..."
garage_cmd bucket allow --read --write --owner "${BUCKET_NAME}" --key "${KEY_NAME}"

echo "[garage-init] Enabling public web access on '${BUCKET_NAME}'..."
garage_cmd bucket website --allow "${BUCKET_NAME}"

if [ -f "${ENV_FILE}" ]; then
  echo "[garage-init] Updating GARAGE_S3_ACCESS_KEY and GARAGE_S3_SECRET_KEY in ${ENV_FILE}..."
  if grep -q '^GARAGE_S3_ACCESS_KEY=' "${ENV_FILE}"; then
    sed -i "s|^GARAGE_S3_ACCESS_KEY=.*|GARAGE_S3_ACCESS_KEY=${ACCESS_KEY}|" "${ENV_FILE}"
  else
    printf '\nGARAGE_S3_ACCESS_KEY=%s\n' "${ACCESS_KEY}" >> "${ENV_FILE}"
  fi
  if grep -q '^GARAGE_S3_SECRET_KEY=' "${ENV_FILE}"; then
    sed -i "s|^GARAGE_S3_SECRET_KEY=.*|GARAGE_S3_SECRET_KEY=${SECRET_KEY}|" "${ENV_FILE}"
  else
    printf 'GARAGE_S3_SECRET_KEY=%s\n' "${SECRET_KEY}" >> "${ENV_FILE}"
  fi
fi

echo "[garage-init] Done!"
echo "  Bucket:     ${BUCKET_NAME}"
echo "  Key Name:   ${KEY_NAME}"
echo "  Access Key: ${ACCESS_KEY}"
