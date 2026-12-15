// @vitest-environment node
import { describe, expect, it } from "vitest"
import { buildStorefrontCsp, generateCspNonce } from "@/lib/security/csp"

describe("storefront CSP helpers", () => {
  it("generates distinct 16-byte base64 nonces", () => {
    const a = generateCspNonce()
    const b = generateCspNonce()
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/)
    expect(b).toMatch(/^[A-Za-z0-9+/]{22}==$/)
    expect(a).not.toBe(b)
  })

  it("builds strict production CSP without unsafe-inline or unsafe-eval in script-src", () => {
    const csp = buildStorefrontCsp("testNonce123==", { isDev: false })
    const scriptDirective = csp.split("; ").find((d) => d.startsWith("script-src "))
    expect(scriptDirective).toBe(
      "script-src 'self' 'nonce-testNonce123==' 'strict-dynamic' https://challenges.cloudflare.com"
    )
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'self'")
    expect(csp).toContain("frame-ancestors 'self'")
    expect(csp).toContain("upgrade-insecure-requests")
  })

  it("allows unsafe-eval and local HTTP/WS in dev mode without upgrade-insecure-requests", () => {
    const csp = buildStorefrontCsp("devNonce==", { isDev: true })
    const scriptDirective = csp.split("; ").find((d) => d.startsWith("script-src "))
    expect(scriptDirective).toContain("'unsafe-eval'")
    expect(csp).toContain("connect-src 'self' https: http: ws:")
    expect(csp).not.toContain("upgrade-insecure-requests")
  })
})
