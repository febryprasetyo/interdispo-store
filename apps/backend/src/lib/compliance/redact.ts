const SECRET_QUERY_PARAMS = ["token", "guest_token", "access_token"]

/** Replaces credential query params (magic-link tokens) in a URL with "[redacted]". Non-URLs pass through. */
export function redactUrlSecrets(value: string): string {
  return value.replace(
    new RegExp(`([?&](?:${SECRET_QUERY_PARAMS.join("|")})=)[^&#\\s"]+`, "gi"),
    "$1[redacted]"
  )
}

/**
 * Notification log previews are shown to admins and kept long-term; they must not carry working
 * credentials. Magic links keep their shape (order id visible) but lose the token.
 */
export function redactPreview(preview: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(preview)) {
    out[key] = typeof value === "string" ? redactUrlSecrets(value) : value
  }
  return out
}
