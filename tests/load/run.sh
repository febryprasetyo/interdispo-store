#!/usr/bin/env bash
# Runs one k6 scenario and stores the summary under tests/load/results/ (gitignored).
#   LOAD_BASE_URL=http://127.0.0.1:9400 LOAD_PUBLISHABLE_KEY=pk_... tests/load/run.sh browse [extra k6 args]
# Uses a local `k6` when installed, otherwise the grafana/k6 Docker image (host network).
set -euo pipefail

scenario="${1:?usage: run.sh <browse|checkout|stock-race|spike|soak> [k6 args]}"
shift
here="$(cd "$(dirname "$0")" && pwd)"
script="scenarios/${scenario}.js"
[[ -f "$here/$script" ]] || { echo "unknown scenario: $scenario" >&2; exit 2; }

base="${LOAD_BASE_URL:-http://127.0.0.1:9400}"
# Load must never hit production by accident (prod backend :9200 / public domains).
if [[ "${LOAD_ALLOW_PRODUCTION:-}" != "1" && "$base" =~ (:9200|interdispo\.(id|com)) ]]; then
  echo "refusing to load-test $base (looks like production); set LOAD_ALLOW_PRODUCTION=1 to override" >&2
  exit 3
fi

mkdir -p "$here/results"
stamp="$(date +%Y%m%d-%H%M%S)"
summary="results/${scenario}-${stamp}.json"
envs=(-e LOAD_BASE_URL="$base" -e LOAD_PUBLISHABLE_KEY="${LOAD_PUBLISHABLE_KEY:-}")
for v in LOAD_VUS LOAD_HOLD LOAD_RACE_SKU; do [[ -n "${!v:-}" ]] && envs+=(-e "$v=${!v}"); done

if command -v k6 >/dev/null 2>&1; then
  (cd "$here" && k6 run "${envs[@]}" --summary-export "$summary" "$script" "$@")
else
  docker run --rm -i --network host --cpus "${LOAD_K6_CPUS:-2}" -u "$(id -u):$(id -g)" \
    -v "$here:/load" -w /load grafana/k6:latest run "${envs[@]}" --summary-export "$summary" "$script" "$@"
fi
echo "summary: tests/load/$summary"
