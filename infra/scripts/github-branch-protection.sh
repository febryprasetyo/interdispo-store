#!/usr/bin/env bash
# Apply branch protection to `main` on GitHub (QA checklist A2). Run manually by the repo owner:
#
#   infra/scripts/github-branch-protection.sh            # dry run: print the payload
#   infra/scripts/github-branch-protection.sh --apply    # apply via `gh api`
#
# Policy:
# - Required status checks (strict = branch must be up to date): the two CI gate jobs.
#   Context names must match the `name:` of the jobs in .github/workflows/ci-cd.yml.
# - PR + 0 approving reviews while solo (2 required CI checks + linear history + no force-push);
#   raise required_approving_review_count to 1 once a second team member joins.
# - enforce_admins=false: the owner can still push hotfixes directly to main
#   (document every bypass in the release notes).
# - No force-push, no branch deletion; linear history; conversations resolved before merge.
set -euo pipefail

REPO="${REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
BRANCH="${BRANCH:-main}"

PAYLOAD='{
  "required_status_checks": {
    "strict": true,
    "contexts": ["Verification Gate", "DB Constraint Tests (PostgreSQL 16)"]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "required_approving_review_count": 0,
    "dismiss_stale_reviews": true
  },
  "restrictions": null,
  "required_linear_history": true,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "required_conversation_resolution": true
}'

if [[ "${1:-}" != "--apply" ]]; then
  echo "Dry run for ${REPO}@${BRANCH}. Payload:"
  echo "$PAYLOAD"
  echo "Re-run with --apply to set it."
  exit 0
fi

echo "$PAYLOAD" | gh api --method PUT "repos/${REPO}/branches/${BRANCH}/protection" --input - >/dev/null
echo "Branch protection applied to ${REPO}@${BRANCH}:"
gh api "repos/${REPO}/branches/${BRANCH}/protection" \
  -q '{checks: .required_status_checks.contexts, strict: .required_status_checks.strict, reviews: .required_pull_request_reviews.required_approving_review_count, enforce_admins: .enforce_admins.enabled}'
