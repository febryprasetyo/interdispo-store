/**
 * Contract test: storefront client -> Next.js proxy (`/api/store/interdispo/*`) -> Medusa (`/store/interdispo/*`).
 * Payload shapes are enforced at compile time through `@interdispo/shared-types`; this test guards what
 * the compiler cannot see: URLs and HTTP methods across the two hops.
 */
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  BACKEND_API_ROOT,
  PROXY_API_ROOT,
  STOREFRONT_ROOT,
  collectRoutes,
  extractPaths,
  listSourceFiles,
  matchesPattern,
} from "./route-contract-helpers"

/** Proxy routes that orchestrate Medusa core endpoints (auth/customers) instead of mirroring a custom route. */
const STOREFRONT_ONLY = new Set([
  "/api/store/interdispo/auth/logout",
  "/api/store/interdispo/auth/me",
  "/api/store/interdispo/auth/register",
])

/** Proxy method that intentionally forwards to a different backend route. */
const METHOD_ALIASES: Record<string, string> = {
  "POST /api/store/interdispo/promotions": "POST /store/interdispo/promotions/validate",
}

const backendRoutes = collectRoutes(BACKEND_API_ROOT, "")
const proxyRoutes = collectRoutes(PROXY_API_ROOT, "/api").filter((r) =>
  r.pattern.startsWith("/api/store/interdispo")
)
const toConcrete = (pattern: string) => pattern.replace(/\[[^\]]+\]/g, "[*]")
const findBackend = (concrete: string) => backendRoutes.find((r) => matchesPattern(concrete, r.pattern))
const findProxy = (concrete: string) => proxyRoutes.find((r) => matchesPattern(concrete, r.pattern))
const rel = (file: string) => path.relative(STOREFRONT_ROOT, file)

describe("route discovery", () => {
  it("finds both route trees", () => {
    expect(backendRoutes.length).toBeGreaterThan(20)
    expect(proxyRoutes.length).toBeGreaterThan(20)
  })
})

describe("proxy -> backend", () => {
  const mirrored = proxyRoutes.filter((r) => !STOREFRONT_ONLY.has(r.pattern))

  it.each(mirrored.flatMap((r) => r.methods.map((m) => [`${m} ${r.pattern}`, m, r.pattern] as const)))(
    "%s has a backend handler",
    (key, method, pattern) => {
      const [targetMethod, targetPath] = (METHOD_ALIASES[key] ?? `${method} ${pattern.replace(/^\/api/, "")}`).split(" ")
      const backend = findBackend(toConcrete(targetPath))
      expect(backend, `no backend route for ${targetPath}`).toBeDefined()
      expect(backend?.methods).toContain(targetMethod)
    }
  )

  it("allowlists only routes that really exist in the storefront", () => {
    for (const p of STOREFRONT_ONLY) expect(findProxy(toConcrete(p))?.pattern).toBe(p)
    for (const key of Object.keys(METHOD_ALIASES)) {
      const [method, p] = key.split(" ")
      expect(findProxy(toConcrete(p))?.methods).toContain(method)
    }
  })
})

describe("URL literals in storefront source", () => {
  const files = listSourceFiles(path.join(STOREFRONT_ROOT, "src"))

  const backendRefs = files.flatMap((f) =>
    extractPaths(fs.readFileSync(f, "utf8"), "/store/interdispo/").map((p) => [p, rel(f)] as const)
  )
  const proxyRefs = files
    .filter((f) => !f.startsWith(PROXY_API_ROOT))
    .flatMap((f) =>
      extractPaths(fs.readFileSync(f, "utf8"), "/api/store/interdispo/").map((p) => [p, rel(f)] as const)
    )

  it("scans a meaningful number of references", () => {
    expect(backendRefs.length).toBeGreaterThan(15)
    expect(proxyRefs.length).toBeGreaterThan(15)
  })

  it.each(backendRefs.filter(([p]) => !p.startsWith("/api/")))("backend path %s (%s) exists", (p) => {
    expect(findBackend(p), `missing backend route for ${p}`).toBeDefined()
  })

  it.each(proxyRefs)("proxy path %s (%s) exists", (p) => {
    expect(findProxy(p), `missing storefront proxy for ${p}`).toBeDefined()
  })
})
