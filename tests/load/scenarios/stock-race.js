// Overselling under load: many buyers hit ONE SKU at the same moment. Set LOAD_RACE_SKU to a product whose
// stock is lower than LOAD_VUS. Afterwards verify-invariants.sql must show reserved <= stocked for every item.
import { CHECKOUT_THRESHOLDS, requireKey } from "../lib/config.js"
import { checkoutSession, loadCatalog } from "../lib/flows.js"

export const options = {
  scenarios: {
    race: { executor: "per-vu-iterations", vus: Number(__ENV.LOAD_VUS || 100), iterations: 1, maxDuration: "2m" },
  },
  thresholds: { checkout_server_errors: CHECKOUT_THRESHOLDS.checkout_server_errors },
}

export function setup() {
  requireKey()
  if (!__ENV.LOAD_RACE_SKU) throw new Error("LOAD_RACE_SKU is not set")
  return loadCatalog()
}

export default function (catalog) {
  checkoutSession(catalog, { sku: __ENV.LOAD_RACE_SKU, quantity: 1 })
}
