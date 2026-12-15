export const CSP_NONCE_HEADER = "x-nonce"

/**
 * Generates a cryptographically random 128-bit base64 nonce using Web Crypto
 * so it works identically in Edge Middleware and Node.js runtimes.
 */
export function generateCspNonce(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  let binary = ""
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

export interface BuildStorefrontCspOptions {
  isDev?: boolean
}

/**
 * Builds a strict per-request Content-Security-Policy for the Next.js Storefront.
 * Production uses nonce + strict-dynamic (no 'unsafe-inline' in script-src).
 */
export function buildStorefrontCsp(
  nonce: string,
  options: BuildStorefrontCspOptions = {}
): string {
  const isDev = Boolean(options.isDev)
  const scriptSrc = isDev
    ? `'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval' https://challenges.cloudflare.com`
    : `'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com`
  const imgSrc = isDev ? "'self' data: blob: https: http:" : "'self' data: blob: https:"
  const connectSrc = isDev ? "'self' https: http: ws:" : "'self' https:"

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    "frame-src 'self' https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ]

  if (!isDev) {
    directives.push("upgrade-insecure-requests")
  }

  return directives.join("; ")
}
