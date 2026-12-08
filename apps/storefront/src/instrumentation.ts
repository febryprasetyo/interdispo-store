import type { Instrumentation } from "next"
import { SENTRY_DSN, sentryBaseOptions } from "./lib/observability/sentry-options"

/** A9 error tracking for the storefront server (Node + edge). No-op without a DSN. */
export async function register() {
  if (!SENTRY_DSN) return
  const Sentry = await import("@sentry/nextjs")
  Sentry.init(sentryBaseOptions as Parameters<typeof Sentry.init>[0])
}

export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (!SENTRY_DSN) return
  const Sentry = await import("@sentry/nextjs")
  Sentry.captureRequestError(...args)
}
