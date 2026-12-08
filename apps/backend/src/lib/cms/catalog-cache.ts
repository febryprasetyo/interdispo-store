/**
 * Short in-process cache for the storefront catalog reads.
 *
 * Every products / product detail / homepage request used to re-read the whole published catalog
 * (A6 load test: 88% of Postgres time). Within the TTL all requests share one result, and concurrent
 * misses share one in-flight query. Checkout re-checks stock under row locks, so a stale value here can
 * only make displayed stock lag by up to the TTL, never oversell.
 *
 * CATALOG_CACHE_TTL_MS (default 10000); 0 disables caching.
 */
export const DEFAULT_CATALOG_CACHE_TTL_MS = 10_000

export function catalogCacheTtlMs(raw: string | undefined = process.env.CATALOG_CACHE_TTL_MS): number {
  if (raw === undefined || raw.trim() === "") return DEFAULT_CATALOG_CACHE_TTL_MS
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_CATALOG_CACHE_TTL_MS
}

export interface CachedLoader<T> {
  get(): Promise<T>
  invalidate(): void
}

export function createCachedLoader<T>(
  load: () => Promise<T>,
  ttlMs: () => number = () => catalogCacheTtlMs(),
  now: () => number = Date.now
): CachedLoader<T> {
  let value: { data: T; expiresAt: number } | null = null
  let inFlight: Promise<T> | null = null
  let generation = 0

  return {
    async get() {
      const ttl = ttlMs()
      if (ttl <= 0) return load()
      if (value && value.expiresAt > now()) return value.data
      if (inFlight) return inFlight

      const startedIn = generation
      const pending = load()
        .then((data) => {
          // An invalidate() during the query means this result may already be outdated: serve it, don't keep it.
          if (startedIn === generation) value = { data, expiresAt: now() + ttl }
          return data
        })
        .finally(() => {
          if (inFlight === pending) inFlight = null
        })
      inFlight = pending
      return pending
    },
    invalidate() {
      generation += 1
      value = null
      inFlight = null
    },
  }
}
