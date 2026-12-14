#!/usr/bin/env bash
# Deploy / rollback the production stack by immutable GHCR image refs (tag = commit SHA).
#
#   infra/scripts/deploy.sh deploy <backend_image:sha> <storefront_image:sha>
#   infra/scripts/deploy.sh rollback      # redeploy the previous recorded release
#   infra/scripts/deploy.sh status        # show current and previous release
#   infra/scripts/deploy.sh up            # re-apply current release (e.g. after a reboot or config change)
#
# State lives in .deploy/ (gitignored) next to the compose file:
#   current.env   BACKEND_IMAGE=... / STOREFRONT_IMAGE=... of the running release
#   previous.env  the release before it (rollback target)
#   history.log   append-only audit trail
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$ROOT/docker-compose.prod.yml}"
STATE_DIR="${DEPLOY_STATE_DIR:-$ROOT/.deploy}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-180}"

mkdir -p "$STATE_DIR"

log() { printf '[deploy] %s\n' "$*"; }
die() { printf '[deploy] ERROR: %s\n' "$*" >&2; exit 1; }

require_immutable() {
  local ref="$1"
  [[ "$ref" == *:* ]] || die "image ref tanpa tag: $ref"
  [[ "${ref##*:}" != "latest" ]] || die "tag :latest tidak diizinkan (pakai commit SHA): $ref"
}

write_release() {
  local file="$1" backend="$2" storefront="$3"
  printf 'BACKEND_IMAGE=%s\nSTOREFRONT_IMAGE=%s\n' "$backend" "$storefront" > "$file"
}

load_release() {
  local file="$1"
  [[ -f "$file" ]] || die "release file tidak ada: $file"
  # shellcheck disable=SC1090
  set -a; . "$file"; set +a
  [[ -n "${BACKEND_IMAGE:-}" && -n "${STOREFRONT_IMAGE:-}" ]] || die "release file tidak lengkap: $file"
}

wait_healthy() {
  local deadline=$((SECONDS + HEALTH_TIMEOUT)) unhealthy
  log "menunggu container sehat (maks ${HEALTH_TIMEOUT}s)..."
  while (( SECONDS < deadline )); do
    unhealthy="$(docker compose -f "$COMPOSE_FILE" ps --format '{{.Name}} {{.Health}}' \
      | awk '$2 != "" && $2 != "healthy" {print $1 " (" $2 ")"}')"
    if [[ -z "$unhealthy" ]]; then
      log "semua container dengan healthcheck berstatus healthy"
      return 0
    fi
    sleep 5
  done
  printf '%s\n' "$unhealthy" >&2
  return 1
}

# Caddyfile di-bind-mount sebagai file tunggal. `git pull` mengganti file (inode baru), sehingga
# container tetap melihat versi lama dan `caddy reload` saja tidak cukup. Bila isinya berbeda,
# config baru divalidasi di container sementara lalu Caddy di-restart (jeda ~1-2 detik).
# Bila sama, cukup reload tanpa downtime. Config yang tidak valid tidak pernah diterapkan.
reload_caddy() {
  local name="${CADDY_CONTAINER:-interdispo-caddy}" host_file="$ROOT/infra/caddy/Caddyfile"
  docker ps --format '{{.Names}}' | grep -qx "$name" || return 0
  [[ -f "$host_file" ]] || return 0
  if docker exec "$name" cat /etc/caddy/Caddyfile 2>/dev/null | cmp -s - "$host_file"; then
    docker exec "$name" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 \
      && log "Caddy di-reload (Caddyfile tidak berubah)" \
      || log "PERINGATAN: reload Caddy gagal, config lama tetap aktif"
    return 0
  fi
  local image upstream
  image="$(docker inspect -f '{{.Config.Image}}' "$name")"
  upstream="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/etc/caddy/upstreams.caddy"}}{{.Source}}{{end}}{{end}}' "$name")"
  local -a args=(--rm -e "APP_DOMAIN=${APP_DOMAIN:-localhost}" -e "API_DOMAIN=${API_DOMAIN:-api.localhost}" -v "$host_file:/etc/caddy/Caddyfile:ro")
  [[ -n "$upstream" ]] && args+=(-v "$upstream:/etc/caddy/upstreams.caddy:ro")
  if docker run "${args[@]}" "$image" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1; then
    docker restart "$name" >/dev/null && log "Caddy di-restart dengan Caddyfile baru" \
      || log "PERINGATAN: restart Caddy gagal, periksa 'docker ps'"
  else
    log "PERINGATAN: Caddyfile baru tidak valid, Caddy tetap memakai config lama"
  fi
}

apply_release() {
  log "backend    = $BACKEND_IMAGE"
  log "storefront = $STOREFRONT_IMAGE"
  docker compose -f "$COMPOSE_FILE" pull
  docker compose -f "$COMPOSE_FILE" up -d --remove-orphans
}

run_migrations() {
  [[ "${SKIP_MIGRATIONS:-0}" == "1" ]] && { log "melewati migrasi (SKIP_MIGRATIONS=1)"; return 0; }
  local services
  services="$(docker compose -f "$COMPOSE_FILE" config --services 2>/dev/null || true)"
  grep -qx 'medusa-server-1' <<< "$services" || return 0
  if grep -qx 'postgres' <<< "$services"; then
    docker compose -f "$COMPOSE_FILE" up -d --wait postgres
  fi
  log "menjalankan migrasi SQL kustom (run-migrations.js) dari image baru..."
  docker compose -f "$COMPOSE_FILE" run --rm --no-deps medusa-server-1 \
    node src/migrations/run-migrations.js \
    || die "migrasi DB gagal — deploy dibatalkan aman tanpa mengubah container berjalan"
}

cmd_deploy() {
  local backend="${1:-}" storefront="${2:-}"
  [[ -n "$backend" && -n "$storefront" ]] || die "pemakaian: deploy <backend_image:sha> <storefront_image:sha>"
  require_immutable "$backend"
  require_immutable "$storefront"

  BACKEND_IMAGE="$backend" STOREFRONT_IMAGE="$storefront" docker compose -f "$COMPOSE_FILE" pull
  BACKEND_IMAGE="$backend" STOREFRONT_IMAGE="$storefront" run_migrations

  local had_current=0
  rm -f "$STATE_DIR/previous.env.bak"
  [[ -f "$STATE_DIR/previous.env" ]] && cp "$STATE_DIR/previous.env" "$STATE_DIR/previous.env.bak"
  if [[ -f "$STATE_DIR/current.env" ]]; then
    had_current=1
    cp "$STATE_DIR/current.env" "$STATE_DIR/previous.env"
  fi
  write_release "$STATE_DIR/current.env" "$backend" "$storefront"
  load_release "$STATE_DIR/current.env"
  apply_release

  if ! wait_healthy; then
    echo "$(date -Is) deploy-unhealthy $BACKEND_IMAGE $STOREFRONT_IMAGE" >> "$STATE_DIR/history.log"
    if (( had_current )); then
      log "release baru tidak sehat, rollback otomatis ke release sebelumnya"
      # Restore state as if this deploy never happened, so a later manual rollback
      # never targets the broken release.
      cp "$STATE_DIR/previous.env" "$STATE_DIR/current.env"
      if [[ -f "$STATE_DIR/previous.env.bak" ]]; then
        mv "$STATE_DIR/previous.env.bak" "$STATE_DIR/previous.env"
      else
        rm -f "$STATE_DIR/previous.env"
      fi
      load_release "$STATE_DIR/current.env"
      apply_release
      wait_healthy || die "rollback otomatis selesai tetapi container belum sehat — periksa 'docker compose ps'"
      echo "$(date -Is) auto-rollback $BACKEND_IMAGE $STOREFRONT_IMAGE" >> "$STATE_DIR/history.log"
    fi
    die "deploy gagal: container tidak sehat"
  fi
  rm -f "$STATE_DIR/previous.env.bak"
  echo "$(date -Is) deploy $BACKEND_IMAGE $STOREFRONT_IMAGE" >> "$STATE_DIR/history.log"
  reload_caddy
  docker image prune -f >/dev/null
  log "deploy selesai"
}

cmd_rollback() {
  [[ -f "$STATE_DIR/previous.env" ]] || die "tidak ada release sebelumnya untuk rollback"
  local failed_backend="" failed_storefront=""
  if [[ -f "$STATE_DIR/current.env" ]]; then
    load_release "$STATE_DIR/current.env"
    failed_backend="$BACKEND_IMAGE"; failed_storefront="$STOREFRONT_IMAGE"
  fi
  load_release "$STATE_DIR/previous.env"
  cp "$STATE_DIR/previous.env" "$STATE_DIR/current.env"
  if [[ -n "$failed_backend" ]]; then
    # Keep the rolled-back-from release as the next rollback target (roll forward again).
    write_release "$STATE_DIR/previous.env" "$failed_backend" "$failed_storefront"
  fi
  load_release "$STATE_DIR/current.env"
  apply_release
  wait_healthy || die "rollback selesai tetapi container belum sehat — periksa 'docker compose ps'"
  echo "$(date -Is) rollback $BACKEND_IMAGE $STOREFRONT_IMAGE" >> "$STATE_DIR/history.log"
  log "rollback selesai"
}

cmd_status() {
  for f in current previous; do
    printf '%-9s ' "$f:"
    if [[ -f "$STATE_DIR/$f.env" ]]; then tr '\n' ' ' < "$STATE_DIR/$f.env"; echo; else echo "(tidak ada)"; fi
  done
  [[ -f "$STATE_DIR/history.log" ]] && { echo "--- 5 entri terakhir ---"; tail -5 "$STATE_DIR/history.log"; }
  return 0
}

cmd_up() {
  load_release "$STATE_DIR/current.env"
  apply_release
  wait_healthy
  reload_caddy
}

case "${1:-}" in
  deploy) shift; cmd_deploy "$@" ;;
  rollback) cmd_rollback ;;
  status) cmd_status ;;
  up) cmd_up ;;
  *) die "pemakaian: $0 {deploy <backend:sha> <storefront:sha>|rollback|status|up}" ;;
esac
