import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getOpsRedis } from "./health"

/**
 * Counts failed webhook deliveries (4xx/5xx we returned to Midtrans/Biteship) in
 * 5-minute Redis buckets, read by the ops-alerts job. Never blocks the webhook.
 */

export const WEBHOOK_BUCKET_MS = 5 * 60_000
const KEY_PREFIX = "interdispo:ops:webhook_fail"

export type WebhookFailureKind = "rejected" | "error"

export function webhookFailureKey(provider: string, kind: WebhookFailureKind, bucket: number): string {
  return `${KEY_PREFIX}:${provider}:${kind}:${bucket}`
}

export function bucketOf(now: number): number {
  return Math.floor(now / WEBHOOK_BUCKET_MS)
}

/** 401/403/404 = rejected (bad signature, unknown order); 5xx = our processing failed. */
export function classifyWebhookStatus(status: number): WebhookFailureKind | null {
  if (status >= 500) return "error"
  if (status === 401 || status === 403 || status === 404) return "rejected"
  return null
}

export async function recordWebhookFailure(provider: string, kind: WebhookFailureKind, now: number = Date.now()): Promise<void> {
  const redis = getOpsRedis()
  if (!redis) return
  const key = webhookFailureKey(provider, kind, bucketOf(now))
  try {
    await redis.multi().incr(key).expire(key, 3600).exec()
  } catch {
    // Counting is best effort.
  }
}

/** Sum of the last `buckets` 5-minute buckets (current one included). */
export async function countWebhookFailures(
  provider: string,
  kind: WebhookFailureKind,
  buckets = 3,
  now: number = Date.now(),
  redis: { mget: (...keys: string[]) => Promise<(string | null)[]> } | null = getOpsRedis()
): Promise<number> {
  if (!redis) return 0
  const current = bucketOf(now)
  const keys = Array.from({ length: buckets }, (_, i) => webhookFailureKey(provider, kind, current - i))
  try {
    const values = await redis.mget(...keys)
    return values.reduce((sum, v) => sum + (Number(v) || 0), 0)
  } catch {
    return 0
  }
}

/** Middleware for /webhooks/*: records the outcome once the response is sent. */
export function webhookFailureMonitor(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction): void {
  const path = (req.originalUrl || req.url || "").split("?")[0]
  const provider = path.split("/").filter(Boolean)[1] ?? "unknown"
  if (typeof res.on === "function") {
    res.on("finish", () => {
      const kind = classifyWebhookStatus(res.statusCode)
      if (kind) void recordWebhookFailure(provider.replace(/[^a-z0-9_-]/gi, "").slice(0, 32) || "unknown", kind)
    })
  }
  next()
}
