import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { extractClientIp } from "../lib/checkout/unpaid-quota"
import { checkRateLimit } from "../lib/security/rate-limiter"

export interface RateLimitMiddlewareOptions {
  scope: string
  max: number
  windowMs: number
  methods?: string[]
}

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000

/**
 * Builds an Express/Medusa middleware enforcing per-IP fixed-window rate limits.
 */
export function createRateLimitMiddleware(opts: RateLimitMiddlewareOptions) {
  const allowedMethods = opts.methods
    ? new Set(opts.methods.map((m) => m.toUpperCase()))
    : null

  return async function rateLimitMiddleware(
    req: MedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ): Promise<void> {
    if (allowedMethods && !allowedMethods.has(req.method.toUpperCase())) {
      next()
      return
    }

    const clientIp =
      extractClientIp(
        req.headers as Record<string, string | string[] | undefined> | undefined,
        req.ip
      ) ?? "unknown"

    const result = await checkRateLimit(`${opts.scope}:${clientIp}`, {
      max: opts.max,
      windowMs: opts.windowMs,
    })

    res.setHeader("X-RateLimit-Limit", String(result.limit))
    res.setHeader("X-RateLimit-Remaining", String(result.remaining))
    res.setHeader("X-RateLimit-Reset", String(result.resetEpochSeconds))

    if (!result.allowed) {
      res.setHeader("Retry-After", String(result.retryAfterSeconds))
      res.status(429).json({
        type: "rate_limit",
        code: "RATE_LIMIT_EXCEEDED",
        message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi.",
      })
      return
    }

    next()
  }
}

export const authLoginRateLimit = createRateLimitMiddleware({
  scope: "auth-login",
  max: 10,
  windowMs: FIFTEEN_MINUTES_MS,
  methods: ["POST"],
})

export const authRegisterRateLimit = createRateLimitMiddleware({
  scope: "auth-register",
  max: 5,
  windowMs: FIFTEEN_MINUTES_MS,
  methods: ["POST"],
})

export const adminActivationRateLimit = createRateLimitMiddleware({
  scope: "admin-activation",
  max: 10,
  windowMs: FIFTEEN_MINUTES_MS,
  methods: ["POST"],
})

export const authResetRateLimit = createRateLimitMiddleware({
  scope: "auth-reset",
  max: 5,
  windowMs: FIFTEEN_MINUTES_MS,
  methods: ["POST"],
})

export const checkoutRateLimit = createRateLimitMiddleware({
  scope: "checkout-complete",
  max: 15,
  windowMs: FIFTEEN_MINUTES_MS,
  methods: ["POST"],
})

export const trackOrderRateLimit = createRateLimitMiddleware({
  scope: "track-order",
  max: 30,
  windowMs: FIFTEEN_MINUTES_MS,
  methods: ["POST"],
})
