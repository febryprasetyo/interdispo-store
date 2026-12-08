import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { errorHandler as medusaErrorHandler } from "@medusajs/framework/http"
import { redactUrlSecrets } from "../compliance/redact"
import { getRequestId } from "./request-context"

/**
 * Error tracking (Sentry SaaS or self-hosted GlitchTip — same SDK and DSN format).
 * Off unless SENTRY_DSN is set. Environment comes from APP_ENVIRONMENT so sandbox
 * and production land in separate environments. No personal data is sent
 * (data collection off; request bodies, cookies, headers and query strings dropped).
 */

type SentryLike = typeof import("@sentry/node")

let sentry: SentryLike | null = null

/** Medusa error types that are the client's fault (4xx); not worth an error event. */
const CLIENT_ERROR_TYPES = new Set([
  "not_found",
  "invalid_data",
  "invalid_argument",
  "not_allowed",
  "unauthorized",
  "duplicate_error",
  "conflict",
  "payment_authorization_error",
])

/** Every Sentry data-collection category off. Shared with the storefront config. */
export const PRIVATE_DATA_COLLECTION: NonNullable<import("@sentry/node").NodeOptions["dataCollection"]> = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  databaseQueryData: false,
  queues: false,
}

export function isReportableError(err: unknown): boolean {
  const e = err as { type?: string; status?: number; statusCode?: number } | null
  if (!e) return false
  const status = e.status ?? e.statusCode
  if (typeof status === "number" && status < 500) return false
  return !(e.type && CLIENT_ERROR_TYPES.has(e.type))
}

/** Strips everything that could carry personal data or secrets from an event. */
export function scrubEvent<T extends { request?: Record<string, unknown>; user?: unknown; breadcrumbs?: unknown }>(event: T): T {
  if (event.request) {
    const url = typeof event.request.url === "string" ? redactUrlSecrets(event.request.url.split("?")[0]) : undefined
    event.request = { method: event.request.method, url }
  }
  delete event.user
  return event
}

export function initErrorTracking(env: NodeJS.ProcessEnv = process.env): boolean {
  const dsn = (env.SENTRY_DSN || "").trim()
  if (!dsn || sentry) return Boolean(sentry)
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Sentry = require("@sentry/node") as SentryLike
    Sentry.init({
      dsn,
      environment: env.APP_ENVIRONMENT || "sandbox",
      release: env.APP_RELEASE || env.GIT_SHA || undefined,
      serverName: env.MEDUSA_WORKER_MODE || "shared",
      // UU PDP: collect nothing that can carry personal data (v11 defaults collect all of it).
      dataCollection: PRIVATE_DATA_COLLECTION,
      tracesSampleRate: Number(env.SENTRY_TRACES_SAMPLE_RATE || 0),
      integrations: [Sentry.captureConsoleIntegration({ levels: ["error"] })],
      beforeSend: (event) => scrubEvent(event as never),
    })
    sentry = Sentry
    return true
  } catch (err) {
    console.warn("[error-tracking] SENTRY_DSN is set but @sentry/node could not start:", (err as Error).message)
    return false
  }
}

export function captureError(err: unknown, context?: Record<string, string | undefined>): void {
  if (!sentry) return
  sentry.withScope((scope) => {
    const requestId = getRequestId()
    if (requestId) scope.setTag("request_id", requestId)
    for (const [k, v] of Object.entries(context ?? {})) if (v) scope.setTag(k, v)
    sentry!.captureException(err)
  })
}

/** Medusa error handler: report server errors, then answer exactly as Medusa does. */
export function reportingErrorHandler() {
  const fallback = medusaErrorHandler()
  return (err: unknown, req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
    if (isReportableError(err)) {
      captureError(err, { route: `${req.method} ${(req.originalUrl || req.url || "").split("?")[0]}` })
    }
    return fallback(err as never, req, res, next)
  }
}
