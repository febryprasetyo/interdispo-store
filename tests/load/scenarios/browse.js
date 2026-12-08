// Browse load: home, catalog (category / sort / search), product pages. Target: p95 < 500 ms, errors < 0.1%.
import { BROWSE_THRESHOLDS, requireKey } from "../lib/config.js"
import { browseSession, loadCatalog } from "../lib/flows.js"

const PEAK = Number(__ENV.LOAD_VUS || 100)
const HOLD = __ENV.LOAD_HOLD || "3m"

export const options = {
  scenarios: {
    browse: {
      executor: "ramping-vus",
      stages: [
        { duration: "1m", target: PEAK },
        { duration: HOLD, target: PEAK },
        { duration: "30s", target: 0 },
      ],
      gracefulRampDown: "30s",
    },
  },
  thresholds: BROWSE_THRESHOLDS,
}

export function setup() {
  requireKey()
  return loadCatalog()
}

export default function (catalog) {
  browseSession(catalog)
}
