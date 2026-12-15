// @vitest-environment node
import { describe, expect, it } from "vitest"
import { NextRequest } from "next/server"
import { config, middleware } from "@/middleware"

function matchesMiddleware(pathname: string): boolean {
  const pattern = Array.isArray(config.matcher) ? config.matcher[0] : config.matcher
  return new RegExp(`^${pattern}$`).test(pathname)
}

describe("legacy catalog & CSP middleware", () => {
  it("308-redirects ?kategori= to the category path keeping other params", () => {
    const res = middleware(new NextRequest("http://localhost/katalog?kategori=masker&sort=newest"))
    expect(res.status).toBe(308)
    expect(res.headers.get("location")).toBe("http://localhost/katalog/masker?sort=newest")
  })

  it("does not apply legacy ?kategori= redirect outside /katalog", () => {
    const res = middleware(new NextRequest("http://localhost/edukasi?kategori=masker"))
    expect(res.status).toBe(200)
    expect(res.headers.get("location")).toBeNull()
  })

  it("passes through catalog URLs without a category and injects strict CSP nonce", () => {
    const res = middleware(new NextRequest("http://localhost/katalog?q=masker"))
    expect(res.status).toBe(200)
    expect(res.headers.get("location")).toBeNull()

    const nonce = res.headers.get("x-nonce")
    const csp = res.headers.get("content-security-policy")
    expect(nonce).toBeTruthy()
    expect(csp).toContain(`'nonce-${nonce}'`)
    expect(csp).toContain("'strict-dynamic'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("frame-ancestors 'self'")
    const scriptDirective = csp?.split(";").find((d) => d.trim().startsWith("script-src"))
    expect(scriptDirective).not.toContain("'unsafe-inline'")
  })

  it("generates a distinct nonce on consecutive requests", () => {
    const first = middleware(new NextRequest("http://localhost/")).headers.get("x-nonce")
    const second = middleware(new NextRequest("http://localhost/")).headers.get("x-nonce")
    expect(first).toBeTruthy()
    expect(second).toBeTruthy()
    expect(first).not.toBe(second)
  })

  it("matches HTML routes and excludes API, static assets, and SEO text/xml endpoints", () => {
    expect(matchesMiddleware("/")).toBe(true)
    expect(matchesMiddleware("/katalog")).toBe(true)
    expect(matchesMiddleware("/produk/masker-medis")).toBe(true)

    expect(matchesMiddleware("/api/health")).toBe(false)
    expect(matchesMiddleware("/_next/static/chunks/main.js")).toBe(false)
    expect(matchesMiddleware("/_next/image")).toBe(false)
    expect(matchesMiddleware("/icons/icon-192.png")).toBe(false)
    expect(matchesMiddleware("/favicon.ico")).toBe(false)
    expect(matchesMiddleware("/robots.txt")).toBe(false)
    expect(matchesMiddleware("/sitemap.xml")).toBe(false)
    expect(matchesMiddleware("/llms.txt")).toBe(false)
  })

  it("does not redirect dot-segment slugs", () => {
    for (const slug of [".", "..", "%2E%2E"]) {
      const res = middleware(new NextRequest(`http://localhost/katalog?kategori=${slug}`))
      expect(res.status).toBe(200)
    }
  })
})
