import { assertSandbox, PROMO_FIXTURES, STOCK_FIXTURES } from "../../src/scripts/seed-sandbox-fixtures"

describe("seed-sandbox-fixtures guard (QA A10)", () => {
  const env = (url: string, appEnv = "sandbox") => ({ DIRECT_DATABASE_URL: url, APP_ENVIRONMENT: appEnv }) as NodeJS.ProcessEnv

  it("runs on sandbox databases", () => {
    expect(() => assertSandbox(env("postgres://u:p@postgres:5432/interdispo_sandbox?sslmode=disable"))).not.toThrow()
    expect(() => assertSandbox(env("postgres://u:p@postgres:5432/interdispo_sandbox_qa"))).not.toThrow()
  })

  it("refuses production databases, production env, and anything not named sandbox", () => {
    expect(() => assertSandbox(env("postgres://u:p@postgres:5432/interdispo_production"))).toThrow(/sandbox database/)
    expect(() => assertSandbox(env("postgres://u:p@postgres:5432/interdispo_sandbox", "production"))).toThrow()
    expect(() => assertSandbox(env("postgres://u:p@postgres:5432/interdispo"))).toThrow()
    expect(() => assertSandbox({} as NodeJS.ProcessEnv)).toThrow()
  })

  it("covers stock 0 / 1 / many and every promo outcome once", () => {
    expect(STOCK_FIXTURES.map((f) => f.available)).toEqual([0, 1, 1000])
    const codes = PROMO_FIXTURES.map((p) => p.code)
    expect(new Set(codes).size).toBe(codes.length)
    expect(codes.every((c) => c.startsWith("QA-"))).toBe(true)
  })
})
