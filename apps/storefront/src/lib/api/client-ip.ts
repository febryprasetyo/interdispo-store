/**
 * Forwards the visitor's IP headers (set by Cloudflare/Caddy at the edge) on server-side
 * calls to the Medusa backend. Without them the backend sees only the storefront container's
 * IP, so per-IP rate limits (login, register, reset, checkout, track-order) become one global
 * bucket shared by every visitor.
 */
const CLIENT_IP_HEADERS = ["cf-connecting-ip", "x-forwarded-for", "x-real-ip"] as const
const SAFE_VALUE = /^[0-9A-Fa-f.:,\s]{2,200}$/

export function clientIpHeaders(req: { headers: Headers }): Record<string, string> {
  const out: Record<string, string> = {}
  for (const name of CLIENT_IP_HEADERS) {
    const value = req.headers.get(name)?.trim()
    if (value && SAFE_VALUE.test(value)) {
      out[name] = value
    }
  }
  return out
}
