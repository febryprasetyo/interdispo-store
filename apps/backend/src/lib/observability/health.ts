import Redis from "ioredis"
import { getPgPool } from "../db"

/**
 * Readiness checks for external uptime monitors. Responses carry only "ok" /
 * "fail" per dependency: no hostnames, versions or error text.
 */

export const WORKER_HEARTBEAT_KEY = "interdispo:ops:worker_heartbeat"
/** Worker heartbeat job runs every minute; 5 minutes without one means it is down. */
export const WORKER_STALE_AFTER_MS = 5 * 60_000

export type CheckStatus = "ok" | "fail"

let redisClient: Redis | null = null

export function getOpsRedis(): Redis | null {
  const url = (process.env.REDIS_URL || "").trim()
  if (!url) return null
  if (!redisClient) {
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      connectTimeout: 1000,
      commandTimeout: 1000,
      enableReadyCheck: false,
      lazyConnect: true,
    })
    redisClient.on("error", () => {
      // Reported through the readiness check instead of crashing the process.
    })
  }
  return redisClient
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ])
}

export async function checkDatabase(): Promise<CheckStatus> {
  try {
    await withTimeout(getPgPool().query("SELECT 1"), 2000)
    return "ok"
  } catch {
    return "fail"
  }
}

export async function checkRedis(redis: Pick<Redis, "ping"> | null = getOpsRedis()): Promise<CheckStatus> {
  if (!redis) return "fail"
  try {
    return (await withTimeout(redis.ping(), 1500)) === "PONG" ? "ok" : "fail"
  } catch {
    return "fail"
  }
}

/** Called by the worker's every-minute heartbeat job. */
export async function recordWorkerHeartbeat(now: number = Date.now()): Promise<void> {
  const redis = getOpsRedis()
  if (!redis) return
  try {
    await redis.set(WORKER_HEARTBEAT_KEY, String(now), "EX", 3600)
  } catch {
    // Missing heartbeat is itself the signal; never fail the job over it.
  }
}

export async function checkWorker(
  redis: Pick<Redis, "get"> | null = getOpsRedis(),
  now: number = Date.now()
): Promise<{ status: CheckStatus; lastSeenSecondsAgo: number | null }> {
  if (!redis) return { status: "fail", lastSeenSecondsAgo: null }
  try {
    const raw = await withTimeout(redis.get(WORKER_HEARTBEAT_KEY), 1500)
    const last = Number(raw)
    if (!raw || !Number.isFinite(last)) return { status: "fail", lastSeenSecondsAgo: null }
    const age = now - last
    return { status: age <= WORKER_STALE_AFTER_MS ? "ok" : "fail", lastSeenSecondsAgo: Math.round(age / 1000) }
  } catch {
    return { status: "fail", lastSeenSecondsAgo: null }
  }
}
