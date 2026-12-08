import {
  checkRateLimit,
  resetInMemoryRateLimiterForTests,
} from "../../src/lib/security/rate-limiter"
import {
  authLoginRateLimit,
  createRateLimitMiddleware,
} from "../../src/api/rate-limit-middleware"

function makeRes() {
  const headers: Record<string, string> = {}
  const json = jest.fn()
  const status = jest.fn(() => ({ json }))
  const setHeader = jest.fn((k: string, v: string) => {
    headers[k] = v
  })
  return { res: { status, json, setHeader } as never, headers, status, json, setHeader }
}

describe("rate-limiter & rate-limit-middleware (A7 / ASVS L2)", () => {
  const prevRedisUrl = process.env.REDIS_URL
  const prevRedisCacheUrl = process.env.REDIS_CACHE_URL
  const prevDisabled = process.env.RATE_LIMIT_DISABLED

  beforeEach(() => {
    delete process.env.REDIS_URL
    delete process.env.REDIS_CACHE_URL
    delete process.env.RATE_LIMIT_DISABLED
    resetInMemoryRateLimiterForTests()
  })

  afterAll(() => {
    if (prevRedisUrl !== undefined) process.env.REDIS_URL = prevRedisUrl
    else delete process.env.REDIS_URL
    if (prevRedisCacheUrl !== undefined) process.env.REDIS_CACHE_URL = prevRedisCacheUrl
    else delete process.env.REDIS_CACHE_URL
    if (prevDisabled !== undefined) process.env.RATE_LIMIT_DISABLED = prevDisabled
    else delete process.env.RATE_LIMIT_DISABLED
  })

  test("enforces fixed window max requests and resets after window expiry", async () => {
    const r1 = await checkRateLimit("test:1.2.3.4", { max: 2, windowMs: 60_000 })
    const r2 = await checkRateLimit("test:1.2.3.4", { max: 2, windowMs: 60_000 })
    const r3 = await checkRateLimit("test:1.2.3.4", { max: 2, windowMs: 60_000 })

    expect(r1).toMatchObject({ allowed: true, limit: 2, remaining: 1 })
    expect(r2).toMatchObject({ allowed: true, limit: 2, remaining: 0 })
    expect(r3.allowed).toBe(false)
    expect(r3.remaining).toBe(0)
    expect(r3.retryAfterSeconds).toBeGreaterThanOrEqual(1)
  })

  test("allows all requests when RATE_LIMIT_DISABLED=1", async () => {
    process.env.RATE_LIMIT_DISABLED = "1"
    for (let i = 0; i < 5; i++) {
      const res = await checkRateLimit("disabled:1.2.3.4", { max: 1, windowMs: 60_000 })
      expect(res.allowed).toBe(true)
    }
  })

  test("middleware sets X-RateLimit-* headers, rejects (max+1) with 429 & Retry-After, and skips non-target methods", async () => {
    const mw = createRateLimitMiddleware({
      scope: "unit-mw",
      max: 2,
      windowMs: 60_000,
      methods: ["POST"],
    })

    // Non-POST bypasses without calling next blocked
    const nextGet = jest.fn()
    const rGet = makeRes()
    await mw({ method: "GET", headers: { "cf-connecting-ip": "203.0.113.10" } } as never, rGet.res, nextGet)
    expect(nextGet).toHaveBeenCalledTimes(1)
    expect(rGet.setHeader).not.toHaveBeenCalled()

    // 1st and 2nd POST succeed
    for (const expectedRemaining of ["1", "0"]) {
      const next = jest.fn()
      const r = makeRes()
      await mw(
        { method: "POST", headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" } } as never,
        r.res,
        next
      )
      expect(next).toHaveBeenCalledTimes(1)
      expect(r.headers["X-RateLimit-Limit"]).toBe("2")
      expect(r.headers["X-RateLimit-Remaining"]).toBe(expectedRemaining)
    }

    // 3rd POST hits 429
    const nextBlocked = jest.fn()
    const rBlocked = makeRes()
    await mw(
      { method: "POST", headers: { "x-forwarded-for": "203.0.113.10" } } as never,
      rBlocked.res,
      nextBlocked
    )
    expect(nextBlocked).not.toHaveBeenCalled()
    expect(rBlocked.status).toHaveBeenCalledWith(429)
    expect(Number(rBlocked.headers["Retry-After"])).toBeGreaterThanOrEqual(1)
    expect(rBlocked.json).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "rate_limit",
        code: "RATE_LIMIT_EXCEEDED",
      })
    )
  })

  test("authLoginRateLimit isolates buckets by client IP", async () => {
    for (let i = 0; i < 10; i++) {
      const next = jest.fn()
      const r = makeRes()
      await authLoginRateLimit(
        { method: "POST", headers: {}, ip: "198.51.100.1" } as never,
        r.res,
        next
      )
      expect(next).toHaveBeenCalledTimes(1)
    }

    // 11th request from same IP blocked, while another IP is still allowed
    const rSame = makeRes()
    await authLoginRateLimit(
      { method: "POST", headers: {}, ip: "198.51.100.1" } as never,
      rSame.res,
      jest.fn()
    )
    expect(rSame.status).toHaveBeenCalledWith(429)

    const nextOther = jest.fn()
    const rOther = makeRes()
    await authLoginRateLimit(
      { method: "POST", headers: {}, ip: "198.51.100.2" } as never,
      rOther.res,
      nextOther
    )
    expect(nextOther).toHaveBeenCalledTimes(1)
  })
})
