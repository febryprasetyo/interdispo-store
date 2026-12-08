// Soak: steady LOAD_VUS (default 60) for LOAD_HOLD (default 2h). Watch monitor.sh output for memory growth
// and Postgres/PgBouncer connection drift; thresholds must still hold at the end.
import { BROWSE_THRESHOLDS, CHECKOUT_THRESHOLDS, requireKey } from "../lib/config.js"
import { browseSession, checkoutSession, loadCatalog } from "../lib/flows.js"

const VUS = Number(__ENV.LOAD_VUS || 60)
const HOLD = __ENV.LOAD_HOLD || "2h"

export const options = {
  scenarios: {
    browsers: { executor: "constant-vus", exec: "browse", vus: Math.max(1, Math.round(VUS * 0.9)), duration: HOLD },
    buyers: { executor: "constant-vus", exec: "buy", vus: Math.max(1, Math.round(VUS * 0.1)), duration: HOLD },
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
  checkoutSession(catalog)
  // Real buyers do not check out back to back.
}
