// Shared settings for the k6 load suite (A6). Run through tests/load/run.sh.
import http from "k6/http"

export const BASE_URL = (__ENV.LOAD_BASE_URL || "http://127.0.0.1:9400").replace(/\/$/, "")
export const API = `${BASE_URL}/store/interdispo`
export const PUBLISHABLE_KEY = __ENV.LOAD_PUBLISHABLE_KEY || ""

/** 409 (out of stock / payment in progress) is a correct business answer, not a failed request. */
http.setResponseCallback(http.expectedStatuses({ min: 200, max: 399 }, 409))

export function headers(extra = {}) {
  return {
    headers: {
      "x-publishable-api-key": PUBLISHABLE_KEY,
      "content-type": "application/json",
      // One synthetic client IP per VU, so per-IP limits behave like real distinct buyers.
      "x-forwarded-for": `10.77.${Math.floor(__VU / 250)}.${__VU % 250}`,
      ...extra.headers,
    },
    tags: extra.tags || {},
  }
}

/** Targets from docs (PRD §121, QA checklist A6). */
export const BROWSE_THRESHOLDS = {
  "http_req_duration{flow:browse}": ["p(95)<500"],
  "http_req_failed{flow:browse}": ["rate<0.001"],
}
export const CHECKOUT_THRESHOLDS = {
  "http_req_duration{flow:checkout}": ["p(95)<1500"],
  "http_req_failed{flow:checkout}": ["rate<0.001"],
  checkout_server_errors: ["count==0"],
}

export function requireKey() {
  if (!PUBLISHABLE_KEY) throw new Error("LOAD_PUBLISHABLE_KEY is not set")
}
