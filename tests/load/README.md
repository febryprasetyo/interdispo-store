# Load tests (A6, k6)

Scenarios run against the Medusa store API (`/store/interdispo/*`). Do **not** point them at production:
`run.sh` refuses `:9200` and public domains unless `LOAD_ALLOW_PRODUCTION=1`.

| Scenario | What | Gate |
|---|---|---|
| `browse` | home, CMS shell, catalog (category / sort / search), 1–2 product pages; ramps to `LOAD_VUS` (100) | p95 < 500 ms, errors < 0.1% |
| `checkout` | 85% browse + 15% guest checkout (areas → rates → complete → charge QRIS, 20% double-submit) | checkout p95 < 1.5 s, 0 5xx, then `verify-invariants.sql` |
| `stock-race` | `LOAD_VUS` buyers hit one SKU (`LOAD_RACE_SKU`) at once | exactly *available* orders succeed, rest 409, 0 oversell |
| `spike` | 0 → `LOAD_VUS` (300) in 1 min, hold `LOAD_HOLD` (2m) | 0 5xx, errors < 0.1% (latency recorded) |
| `soak` | steady `LOAD_VUS` (60) for `LOAD_HOLD` (2h) | thresholds hold to the end; flat memory / connections in `monitor.sh` |

409 (out of stock, payment in progress) counts as a correct answer, not a failure. Each order uses a fresh
synthetic buyer (phone / e-mail / `X-Forwarded-For`), so the unpaid-order quota does not throttle the load.

## Running against an isolated stack (recommended)

Checkout scenarios create orders, so run them on a throwaway backend with **mock** providers
(`MIDTRANS_PROVIDER_MODE=mock`, `BITESHIP_PROVIDER_MODE=mock`, `WA_PROVIDER=mock`, no `RESEND_API_KEY`) and a
throwaway database (for example a copy of sandbox). Cap it to the target VPS so numbers mean something:
XL = 4 vCPU / 8 GB in total (we used backend 2 CPU / 3 GB, Postgres 1.5 CPU / 2 GB, Redis 0.25 CPU).

```bash
export LOAD_BASE_URL=http://127.0.0.1:9400 LOAD_PUBLISHABLE_KEY=pk_...
tests/load/monitor.sh perf-pg interdispo_perf perf-backend perf-pg perf-redis > tests/load/results/monitor.csv &
LOAD_VUS=100 tests/load/run.sh checkout
docker exec -i perf-pg psql -U interdispo -d interdispo_perf < tests/load/verify-invariants.sql   # all sections empty
```

`run.sh` uses a local `k6` if installed, otherwise the `grafana/k6` image. Summaries go to `tests/load/results/`
(gitignored); record the headline numbers per major release in the QA checklist (A6 baseline table).

## Frontend (Lighthouse)

`lighthouserc.json` holds the Core Web Vitals budget (mobile: LCP < 2.5 s, CLS < 0.1, TBT < 200 ms as the lab
proxy for INP). Run it against a **production build** of the storefront, never `next dev`.
