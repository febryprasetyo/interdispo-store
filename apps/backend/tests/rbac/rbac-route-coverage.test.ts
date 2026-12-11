/**
 * QA A3 — every custom Admin endpoint is protected by RBAC.
 *
 * Discovers every `src/api/admin/**\/route.ts` and every exported HTTP method, then runs the
 * real middleware chain from `src/api/middlewares.ts` (matched by path) for:
 * - an admin with NO permissions -> must be stopped with 403 RBAC_FORBIDDEN;
 * - a super_admin -> must pass every guard.
 * A new admin route without a matching RBAC matcher fails this test.
 */
import * as fs from "fs"
import * as path from "path"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveEffectiveAccess } from "../../src/lib/rbac"

const mockAccessLookup = jest.fn()
jest.mock("../../src/lib/rbac-store", () => ({
  getUserEffectiveAccess: (...args: unknown[]) => mockAccessLookup(...args),
}))

// eslint-disable-next-line @typescript-eslint/no-require-imports
const middlewaresConfig = require("../../src/api/middlewares").default as {
  routes: Array<{ matcher: string; middlewares: Array<(req: unknown, res: unknown, next: () => void) => unknown> }>
}

/**
 * Open to any authenticated admin by design (session bootstrap). The route itself still
 * rejects requests without an admin session (401).
 */
const RBAC_EXEMPT = new Set([
  "GET /admin/rbac/me",
  // Self-service password change; the handler verifies the current password of the signed-in admin.
  "POST /admin/rbac/me/password",
  // Environment switcher banner (production/sandbox) shown to every signed-in admin.
  "GET /admin/interdispo/environment",
])

const ADMIN_API_DIR = path.join(__dirname, "../../src/api/admin")
const METHOD_RE = /export\s+(?:async\s+function|const)\s+(GET|POST|PATCH|PUT|DELETE)\b/g

function discoverAdminEndpoints(): Array<{ method: string; urlPath: string; file: string }> {
  const out: Array<{ method: string; urlPath: string; file: string }> = []
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name === "route.ts") {
        const rel = path.relative(ADMIN_API_DIR, path.dirname(full)).split(path.sep).join("/")
        const urlPath = `/admin/${rel}`.replace(/\[([^\]]+)\]/g, "sample_$1")
        const src = fs.readFileSync(full, "utf8")
        for (const m of src.matchAll(METHOD_RE)) {
          out.push({ method: m[1], urlPath, file: path.relative(process.cwd(), full) })
        }
      }
    }
  }
  walk(ADMIN_API_DIR)
  return out.sort((a, b) => `${a.urlPath} ${a.method}`.localeCompare(`${b.urlPath} ${b.method}`))
}

function matcherToRegex(matcher: string): RegExp {
  const pattern = matcher
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/:[A-Za-z_]+/g, "[^/]+"))
    .join(".*")
  return new RegExp(`^${pattern}$`)
}

function createRes() {
  const res = { statusCode: 0, body: null as unknown }
  const api = {
    status(code: number) {
      res.statusCode = code
      return api
    },
    json(payload: unknown) {
      res.body = payload
      return api
    },
  }
  return { res, api }
}

/** Runs every matching middleware in order; returns the response if one stopped the request. */
async function runChain(method: string, urlPath: string) {
  const chain = middlewaresConfig.routes
    .filter((r) => matcherToRegex(r.matcher).test(urlPath))
    .flatMap((r) => r.middlewares)
  const req = { method, path: urlPath, url: urlPath, originalUrl: urlPath, body: {}, auth_context: { actor_id: "usr_qa" } }
  for (const mw of chain) {
    const { res, api } = createRes()
    let nextCalled = false
    await mw(req as unknown as MedusaRequest, api as unknown as MedusaResponse, () => {
      nextCalled = true
    })
    if (!nextCalled) return { stopped: true, matched: chain.length, ...res }
  }
  return { stopped: false, matched: chain.length, statusCode: 0, body: null }
}

const endpoints = discoverAdminEndpoints()

describe("RBAC coverage — every custom Admin endpoint", () => {
  test("discovers the custom admin routes", () => {
    expect(endpoints.length).toBeGreaterThanOrEqual(40)
  })

  describe("admin with no permissions is denied (403 RBAC_FORBIDDEN)", () => {
    beforeAll(() => {
      mockAccessLookup.mockResolvedValue({ access: { role: "admin_cs", permissions: {} } })
    })

    test.each(endpoints.filter((e) => !RBAC_EXEMPT.has(`${e.method} ${e.urlPath}`)).map((e) => [e.method, e.urlPath, e.file]))(
      "%s %s",
      async (method, urlPath, file) => {
        const result = await runChain(method, urlPath)
        if (result.matched === 0) {
          throw new Error(`${method} ${urlPath} (${file}) has no RBAC matcher in src/api/middlewares.ts`)
        }
        expect(result.stopped).toBe(true)
        expect(result.statusCode).toBe(403)
        expect(result.body).toMatchObject({ code: "RBAC_FORBIDDEN" })
      }
    )
  })

  describe("super_admin passes every guard", () => {
    beforeAll(() => {
      mockAccessLookup.mockResolvedValue({
        access: resolveEffectiveAccess({ version: 1, role: "super_admin", overrides: {} }),
      })
    })

    test.each(endpoints.map((e) => [e.method, e.urlPath]))("%s %s", async (method, urlPath) => {
      const result = await runChain(method, urlPath)
      expect(result.stopped).toBe(false)
    })
  })

  test("documented exemptions still exist (remove from RBAC_EXEMPT when a route is deleted)", () => {
    for (const key of RBAC_EXEMPT) {
      const [method, urlPath] = key.split(" ")
      expect(endpoints.some((e) => e.method === method && e.urlPath === urlPath)).toBe(true)
    }
  })
})
