const OPTIMIZABLE_HTTPS_HOSTS = new Set([
  "api.interdispo.co.id",
  "www.interdispo.co.id",
  "interdispo.co.id",
])

function isAllowedRemoteUrl(url: URL): boolean {
  if (url.protocol === "https:") {
    if (OPTIMIZABLE_HTTPS_HOSTS.has(url.hostname)) return true
    if (url.hostname.endsWith(".interdispo.co.id")) return true
    if (url.hostname.endsWith(".interdispo.id")) return true
    return false
  }
  if (url.protocol === "http:") {
    return url.hostname === "localhost" || url.hostname === "127.0.0.1"
  }
  return false
}

/**
 * Checks whether an image URL matches `next.config.ts` `images.remotePatterns`
 * and is a non-SVG raster asset safe for Next.js `/_next/image` optimization.
 */
export function canOptimizeImage(src?: string | null): boolean {
  const trimmed = src?.trim()
  if (!trimmed) return false
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return false

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    const pathOnly = trimmed.split(/[?#]/)[0].toLowerCase()
    return !pathOnly.endsWith(".svg")
  }

  try {
    const parsed = new URL(trimmed)
    const pathOnly = parsed.pathname.toLowerCase()
    if (pathOnly.endsWith(".svg")) return false
    return isAllowedRemoteUrl(parsed)
  } catch {
    return false
  }
}
