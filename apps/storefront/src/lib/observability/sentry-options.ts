/**
 * Shared Sentry/GlitchTip options for the storefront (server, edge and browser).
 * Off unless NEXT_PUBLIC_SENTRY_DSN is set at build time. UU PDP: nothing that can
 * carry personal data is collected (v11 defaults collect cookies, headers, bodies,
 * query strings and user info), and URLs lose their query string.
 */
export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || ""

export const SENTRY_ENVIRONMENT = process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || "sandbox"

type EventLike = { request?: { url?: string; method?: string }; user?: unknown }

export function scrubEvent<T>(event: T): T {
  const e = event as EventLike
  if (e.request) {
    e.request = {
      method: e.request.method,
      url: typeof e.request.url === "string" ? e.request.url.split("?")[0] : undefined,
    }
  }
  delete e.user
  return event
}

export const sentryBaseOptions = {
  dsn: SENTRY_DSN,
  environment: SENTRY_ENVIRONMENT,
  tracesSampleRate: 0,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
  },
  beforeSend: scrubEvent,
}
