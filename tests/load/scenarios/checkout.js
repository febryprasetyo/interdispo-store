// Mixed traffic: ~85% browsing, ~15% guest checkout (with some double-submit retries).
// Target: checkout p95 < 1.5 s, browse p95 < 500 ms, 0 server errors. Run verify-invariants.sql afterwards
// for 0 double orders / 0 overselling.
import { BROWSE_THRESHOLDS, CHECKOUT_THRESHOLDS, requireKey } from "../lib/config.js"
import { browseSession, checkoutSession, loadCatalog } from "../lib/flows.js"

const PEAK = Number(__ENV.LOAD_VUS || 100)
const HOLD = __ENV.LOAD_HOLD || "3m"
const stages = [
  { duration: "1m", target: PEAK },
  { duration: HOLD, target: PEAK },
  { duration: "30s", target: 0 },
]

export const options = {
  scenarios: {
    browsers: { executor: "ramping-vus", exec: "browse", stages: stages.map((s) => ({ ...s, target: Math.round(s.target * 0.85) })) },
    buyers: { executor: "ramping-vus", exec: "buy", stages: stages.map((s) => ({ ...s, target: Math.max(s.target ? 1 : 0, Math.round(s.target * 0.15)) })) },
  },
  thresholds: { ...BROWSE_THRESHOLDS, ...CHECKOUT_THRESHOLDS },
}

export function setup() {
  requireKey()
  return loadCatalog()
}

export function browse(catalog) {
  browseSession(catalog)
}

export function buy(catalog) {
  checkoutSession(catalog, { retrySameKey: Math.random() < 0.2 })
}
