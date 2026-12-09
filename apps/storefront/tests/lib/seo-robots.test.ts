import { afterEach, describe, expect, it, vi } from "vitest"
import { buildRobots } from "@/lib/seo/robots-rules"

const getCmsShell = vi.fn()
vi.mock("@/lib/api/server", () => ({ storefrontServerApi: { getCmsShell: (...a: unknown[]) => getCmsShell(...a) } }))

afterEach(() => {
  vi.unstubAllEnvs()
  getCmsShell.mockReset()
})

const DISALLOW = [
  "/akun", "/checkout", "/masuk", "/daftar", "/lupa-sandi", "/reset-sandi", "/lacak-pesanan",
  "/api/", "/*?*q=", "/*?*sort=", "/*?*minPrice=", "/*?*maxPrice=", "/*?*izin=", "/*?*inStock=",
]
const AI = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Bingbot"]

describe("buildRobots", () => {
  it("disallows everything without sitemap when not indexable", () => {
    expect(buildRobots(false)).toEqual({ rules: [{ userAgent: "*", disallow: "/" }] })
  })

  it("allows crawling with private and filter paths disallowed when indexable", () => {
    vi.stubEnv("SITE_URL", "")
    const r = buildRobots(true)
    const rules = r.rules as Array<{ userAgent: string | string[]; allow?: string; disallow?: string[] }>
    const star = rules.find((x) => x.userAgent === "*")!
    expect(star.allow).toBe("/")
    for (const p of DISALLOW) expect(star.disallow).toContain(p)
    const ai = rules.find((x) => Array.isArray(x.userAgent))!
    expect(ai.userAgent).toEqual(AI)
    expect(ai.allow).toBe("/")
    for (const p of DISALLOW) expect(ai.disallow).toContain(p)
    expect(r.sitemap).toBe("https://www.interdispo.co.id/sitemap.xml")
  })
})

describe("robots() fail-closed", () => {
  it("returns disallow-all when the CMS call rejects", async () => {
    vi.stubEnv("SITE_ENV", "production")
    getCmsShell.mockRejectedValue(new Error("timeout"))
    const robots = (await import("@/app/robots")).default
    expect(await robots()).toEqual({ rules: [{ userAgent: "*", disallow: "/" }] })
  })

  it("returns the allow rules when production and CMS production", async () => {
    vi.stubEnv("SITE_ENV", "production")
    getCmsShell.mockResolvedValue({ environment: "production" })
    const robots = (await import("@/app/robots")).default
    const r = await robots()
    expect(r.sitemap).toBeDefined()
  })
})
