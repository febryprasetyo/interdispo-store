import { SENTRY_DSN, sentryBaseOptions } from "./lib/observability/sentry-options"

// A9 error tracking in the browser. The SDK is only downloaded when a DSN was set at build time.
if (SENTRY_DSN) {
  void import("@sentry/nextjs").then((Sentry) => {
    Sentry.init(sentryBaseOptions as Parameters<typeof Sentry.init>[0])
  })
}
