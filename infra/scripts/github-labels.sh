#!/usr/bin/env bash
# Create/update QA triage labels on GitHub (docs/qa/qa-process.md §4).
#
#   infra/scripts/github-labels.sh            # dry run: list labels
#   infra/scripts/github-labels.sh --apply    # create or update via `gh api`
set -euo pipefail

REPO="${REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"

# name|color|description
LABELS=(
  "severity:S1|b60205|Critical: uang/stok/data salah, sistem down, kebocoran data. Fix <= 4 jam"
  "severity:S2|d93f0b|Major: fitur inti rusak, ada workaround. Fix <= 2 hari kerja"
  "severity:S3|fbca04|Minor: fitur non-inti / UX. Sprint berikutnya"
  "severity:S4|c5def5|Cosmetic. Backlog"
  "priority:P0|5319e7|Kerjakan sekarang"
  "priority:P1|7057ff|Rilis ini"
  "priority:P2|a295ff|Rilis berikutnya"
  "priority:P3|d4c5f9|Backlog"
  "type:bug|d73a4a|Perilaku salah"
  "type:regression|e11d21|Dulu benar, rusak karena perubahan"
  "type:test-gap|0e8a16|Area tanpa test otomatis"
  "status:needs-triage|ededed|Belum ditriase QA"
  "env:production|000000|Terjadi di production"
  "env:sandbox|666666|Terjadi di sandbox"
  "area:checkout|1d76db|Checkout"
  "area:payment|1d76db|Pembayaran Midtrans"
  "area:stock|1d76db|Stok / inventory"
  "area:shipping|1d76db|Pengiriman Biteship"
  "area:notification|1d76db|Email / WhatsApp"
  "area:cms|1d76db|Konten CMS"
  "area:admin|1d76db|Admin"
  "area:rbac|1d76db|Hak akses Admin"
  "area:storefront|1d76db|UI storefront"
  "area:infra|1d76db|Infra / deploy / CI"
)

if [[ "${1:-}" != "--apply" ]]; then
  echo "Dry run for ${REPO} (${#LABELS[@]} labels):"
  printf '  %s\n' "${LABELS[@]}"
  echo "Re-run with --apply to create/update them."
  exit 0
fi

for entry in "${LABELS[@]}"; do
  IFS='|' read -r name color desc <<< "$entry"
  encoded_name=$(jq -rn --arg s "$name" '$s|@uri' 2>/dev/null || printf '%s' "${name//:/%3A}")
  if gh api -X PATCH "repos/${REPO}/labels/${encoded_name}" \
    -f "new_name=${name}" -f "color=${color}" -f "description=${desc}" >/dev/null 2>&1; then
    echo "ok  $name (updated)"
  else
    gh api -X POST "repos/${REPO}/labels" \
      -f "name=${name}" -f "color=${color}" -f "description=${desc}" >/dev/null
    echo "ok  $name (created)"
  fi
done
