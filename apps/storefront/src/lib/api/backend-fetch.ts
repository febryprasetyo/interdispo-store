import { MEDUSA_PUBLISHABLE_KEY, SERVER_BACKEND_URL } from "./config"

export const BACKEND_TIMEOUT_MS = 4000

export class BackendNotFoundError extends Error {
  constructor(path: string) {
    super(`Backend resource not found: ${path}`)
  }
}

function backendHeaders(): HeadersInit {
  return MEDUSA_PUBLISHABLE_KEY
    ? { "Content-Type": "application/json", "x-publishable-api-key": MEDUSA_PUBLISHABLE_KEY }
    : { "Content-Type": "application/json" }
}

/** Raw no-store fetch to the Medusa backend (throws on network/timeout/non-2xx). */
export async function fetchBackendJson<T>(
  path: string,
  options?: { treatAny404AsNotFound?: boolean }
): Promise<T> {
  if (!SERVER_BACKEND_URL) throw new Error("SERVER_BACKEND_URL is not configured")
  const res = await fetch(`${SERVER_BACKEND_URL}${path}`, {
    headers: backendHeaders(),
    cache: "no-store",
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  })
  if (res.status === 404) {
    // Only a CMS-specific 404 means "content missing"; a generic 404 means the route is absent.
    const body = (await res.json().catch(() => ({}))) as { code?: string; type?: string }
    if (
      options?.treatAny404AsNotFound ||
      body.code === "CMS_ARTICLE_NOT_FOUND" ||
      body.code === "PRODUCT_NOT_FOUND" ||
      body.code === "STATIC_PAGE_NOT_FOUND" ||
      body.code === "CMS_STATIC_PAGE_NOT_FOUND" ||
      body.type === "not_found"
    ) {
      throw new BackendNotFoundError(path)
    }
  }
  if (!res.ok) throw new Error(`Backend request failed (${res.status}): ${path}`)
  return (await res.json()) as T
}

/**
 * Fetches CMS data from the backend; on any failure (unset URL, timeout, 5xx) logs a
 * non-blocking warning and returns the local mock so visitors never see an error page.
 * A backend 404 is propagated as `null` via `onNotFound` when provided.
 */
export async function serverCmsFetch<T>(
  path: string,
  fallbackFn: () => T | Promise<T>,
  onNotFound?: () => T,
  options?: { treatAny404AsNotFound?: boolean }
): Promise<T> {
  if (!SERVER_BACKEND_URL) return fallbackFn()
  try {
    return await fetchBackendJson<T>(path, options)
  } catch (err) {
    if (err instanceof BackendNotFoundError && onNotFound) return onNotFound()
    console.warn(`[storefront-cms] Falling back to mock for ${path}:`, (err as Error).message)
    return fallbackFn()
  }
}

/** Generic name for backend reads with mock fallback (CMS, catalog, ...). */
export const serverBackendFetch = serverCmsFetch
