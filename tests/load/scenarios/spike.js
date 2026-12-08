// Payday promo spike: 0 -> LOAD_VUS (default 300) in 1 minute, hold, drop. Same 85/15 browse/checkout mix.
// Pass/fail: no 5xx and errors < 0.1%; latency is recorded (X2L target), not gated, during the spike.
import { requireKey } from "../lib/config.js"
import { browseSession, checkoutSession, loadCatalog } from "../lib/flows.js"

const PEAK = Number(__ENV.LOAD_VUS || 300)
const HOLD = __ENV.LOAD_HOLD || "2m"
const stages = (share) => [
  { duration: "1m", target: Math.round(PEAK * share) },
  { duration: HOLD, target: Math.round(PEAK * share) },
  { duration: "30s", target: 0 },
]

export const options = {
  scenarios: {
    browsers: { executor: "ramping-vus", exec: "browse", stages: stages(0.85) },
    buyers: { executor: "ramping-vus", exec: "buy", stages: stages(0.15) },
  },
  thresholds: {
    http_req_failed: ["rate<0.001"],
    checkout_server_errors: ["count==0"],
  },
}

export function setup() {
  requireKey()
  return loadCatalog()
}

export function browse(catalog) {
  browseSession(catalog)
}

export function buy(catalog) {
  checkoutSession(catalog)
}
