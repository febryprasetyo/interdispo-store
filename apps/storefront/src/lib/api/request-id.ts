/**
 * Forwards the edge request id (set by Caddy as X-Request-Id) on server-side calls
 * to the Medusa backend, so the storefront hop and the backend log share one id.
 */
const VALID_ID = /^[A-Za-z0-9._:-]{8,80}$/

export function requestIdHeader(req: { headers: Headers }): Record<string, string> {
  const id = req.headers.get("x-request-id")
  return id && VALID_ID.test(id) ? { "x-request-id": id } : {}
}
