import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveEffectiveAccess } from "../../src/lib/rbac"

const mockAccessLookup = jest.fn()
jest.mock("../../src/lib/rbac-store", () => ({
  getUserEffectiveAccess: (...args: unknown[]) => mockAccessLookup(...args),
}))

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { isSingleOrderDetailRead, requireOrderAccess } = require("../../src/api/rbac-middleware")

function run(method: string, url: string) {
  const req = { method, url, originalUrl: url, auth_context: { actor_id: "usr_wh" } }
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
  let passed = false
  return Promise.resolve(
    requireOrderAccess(req as unknown as MedusaRequest, api as unknown as MedusaResponse, () => {
      passed = true
    })
  ).then(() => ({ passed, ...res }))
}

describe("Order detail read access for warehouse staff", () => {
  beforeAll(() => {
    mockAccessLookup.mockResolvedValue({
      access: resolveEffectiveAccess({ version: 1, role: "warehouse_staff", overrides: {} }),
    })
  })

  test.each([
    ["GET", "/admin/orders/order_01ABC?fields=*items", true],
    ["GET", "/admin/orders/interdispo/order_01ABC", true],
    ["GET", "/admin/orders", false],
    ["GET", "/admin/orders/interdispo", false],
    ["GET", "/admin/orders/interdispo?status=paid", false],
    ["GET", "/admin/orders/order_01ABC/changes", false],
    ["POST", "/admin/orders/order_01ABC", false],
  ])("isSingleOrderDetailRead(%s %s) = %s", (method, url, expected) => {
    expect(isSingleOrderDetailRead({ method, originalUrl: url } as unknown as MedusaRequest)).toBe(expected)
  })

  test("warehouse can read one order", async () => {
    expect((await run("GET", "/admin/orders/order_01ABC")).passed).toBe(true)
    expect((await run("GET", "/admin/orders/interdispo/order_01ABC")).passed).toBe(true)
  })

  test.each([
    ["GET", "/admin/orders"],
    ["GET", "/admin/orders/interdispo"],
    ["POST", "/admin/orders/order_01ABC"],
    ["POST", "/admin/orders/order_01ABC/complete"],
  ])("warehouse is denied %s %s", async (method, url) => {
    const result = await run(method, url)
    expect(result.passed).toBe(false)
    expect(result.statusCode).toBe(403)
  })
})
