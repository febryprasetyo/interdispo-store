import Redis from "ioredis"

export interface RateLimitOptions {
  max: number
  windowMs: number
}

export interface RateLimitCheckResult {
  allowed: boolean
  limit: number
  remaining: number
  resetEpochSeconds: number
  retryAfterSeconds: number
}

interface MemoryBucket {
  count: number
  expiresAtMs: number
}

const memoryBuckets = new Map<string, MemoryBucket>()
let redisClient: Redis | null = null
let lastCleanupMs = 0

function getRedisClient(): Redis | null {
  const url = (process.env.REDIS_CACHE_URL || process.env.REDIS_URL || "").trim()
  if (!url) return null
  if (!redisClient) {
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      connectTimeout: 800,
      commandTimeout: 800,
      enableReadyCheck: false,
      lazyConnect: true,
    })
    redisClient.on("error", () => {
      // Fall back gracefully to in-memory limiter when Redis is unreachable
    })
  }
  return redisClient
}

function cleanupExpiredMemoryBuckets(now: number): void {
  if (now - lastCleanupMs < 60_000 && memoryBuckets.size < 2000) return
  lastCleanupMs = now
  for (const [key, bucket] of memoryBuckets.entries()) {
    if (bucket.expiresAtMs <= now) {
      memoryBuckets.delete(key)
    }
  }
}

function checkInMemory(key: string, opts: RateLimitOptions, now: number): RateLimitCheckResult {
  cleanupExpiredMemoryBuckets(now)
  const existing = memoryBuckets.get(key)
  let bucket: MemoryBucket
  if (!existing || existing.expiresAtMs <= now) {
    bucket = { count: 1, expiresAtMs: now + opts.windowMs }
    memoryBuckets.set(key, bucket)
  } else {
    bucket = { count: existing.count + 1, expiresAtMs: existing.expiresAtMs }
    memoryBuckets.set(key, bucket)
  }

  const allowed = bucket.count <= opts.max
  const remaining = Math.max(0, opts.max - bucket.count)
  const ttlMs = Math.max(1000, bucket.expiresAtMs - now)
  return {
    allowed,
    limit: opts.max,
    remaining,
    resetEpochSeconds: Math.ceil(bucket.expiresAtMs / 1000),
    retryAfterSeconds: allowed ? 0 : Math.ceil(ttlMs / 1000),
  }
}

/**
 * Checks and increments a fixed-window rate limit counter in Redis, falling back to
 * an in-memory Map when Redis is unavailable. Honors RATE_LIMIT_DISABLED=1 for load tests.
 */
export async function checkRateLimit(
  key: string,
  opts: RateLimitOptions
): Promise<RateLimitCheckResult> {
  const now = Date.now()
  if (process.env.RATE_LIMIT_DISABLED === "1") {
    return {
      allowed: true,
      limit: opts.max,
      remaining: opts.max,
      resetEpochSeconds: Math.ceil((now + opts.windowMs) / 1000),
      retryAfterSeconds: 0,
    }
  }

  const redis = getRedisClient()
  if (redis) {
    try {
      const redisKey = `rl:${key}`
      const count = await redis.incr(redisKey)
      let ttlMs = opts.windowMs
      if (count === 1) {
        await redis.pexpire(redisKey, opts.windowMs)
      } else {
        const currentTtl = await redis.pttl(redisKey)
        if (currentTtl > 0) {
          ttlMs = currentTtl
        } else {
          await redis.pexpire(redisKey, opts.windowMs)
        }
      }

      const allowed = count <= opts.max
      const remaining = Math.max(0, opts.max - count)
      return {
        allowed,
        limit: opts.max,
        remaining,
        resetEpochSeconds: Math.ceil((now + ttlMs) / 1000),
        retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil(ttlMs / 1000)),
      }
    } catch {
      // Fall back to in-memory bucket
    }
  }

  return checkInMemory(key, opts, now)
}

/** Clears in-memory rate limit buckets (test helper). */
export function resetInMemoryRateLimiterForTests(): void {
  memoryBuckets.clear()
  lastCleanupMs = 0
}
