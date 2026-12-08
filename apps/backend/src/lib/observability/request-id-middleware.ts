import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { normalizeRequestId, REQUEST_ID_HEADER, runWithContext } from "./request-context"

/**
 * Adopts the X-Request-Id set by Caddy (or makes one), echoes it on the response,
 * and runs the rest of the request inside that correlation context.
 */
export function requestIdMiddleware(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction): void {
  const requestId = normalizeRequestId(req.headers?.[REQUEST_ID_HEADER])
  if (typeof res.setHeader === "function") res.setHeader("X-Request-Id", requestId)
  runWithContext({ requestId }, () => next())
}
