import { type Job, Queue, UnrecoverableError, Worker } from "bullmq"
import IORedis from "ioredis"
import { getPgPool } from "../db"
import { getWhatsAppProvider } from "./index"
import {
  WhatsAppSendError,
  type WhatsAppProviderName,
  type WhatsAppSendInput,
} from "./types"
import { getRequestId, runAsJob } from "../observability/request-context"

export const WA_NOTIFICATION_QUEUE_NAME = "interdispo-wa-notifications"
export const WA_PAYMENT_PAID_JOB_NAME = "guest-payment-paid-wa"
export const WA_MAX_ATTEMPTS = 5

export interface WaNotificationJobData {
  logId: string
  orderId: string
  displayId: string
  recipientPhone: string
  provider: WhatsAppProviderName
  sendInput: WhatsAppSendInput
  /** Correlation id of the request that queued this job (A9). */
  requestId?: string
}

let redisConnection: IORedis | null = null
let waQueue: Queue<WaNotificationJobData> | null = null
let waWorker: Worker<WaNotificationJobData> | null = null

function getRedisUrl(): string {
  return process.env.REDIS_URL?.trim() || "redis://127.0.0.1:6379"
}

/** Returns a lazy singleton IORedis connection configured for BullMQ. */
export function getWaRedisConnection(): IORedis {
  if (!redisConnection) {
    redisConnection = new IORedis(getRedisUrl(), {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    })
    redisConnection.on("error", (err) => {
      console.error("[wa-queue] Redis connection error:", err.message)
    })
  }
  return redisConnection
}

/** Returns a lazy singleton BullMQ Queue for WhatsApp notifications. */
export function getWaNotificationQueue(): Queue<WaNotificationJobData> {
  if (!waQueue) {
    waQueue = new Queue<WaNotificationJobData>(WA_NOTIFICATION_QUEUE_NAME, {
      connection: getWaRedisConnection(),
      defaultJobOptions: {
        attempts: WA_MAX_ATTEMPTS,
        backoff: {
          type: "exponential",
          delay: 5000,
        },
        removeOnComplete: { age: 86400, count: 1000 },
        removeOnFail: { age: 604800, count: 2000 },
      },
    })
  }
  return waQueue
}

/**
 * Processes a single WhatsApp notification job and updates `interdispo_notification_logs`.
 */
export async function processWaNotificationJob(
  job: Pick<Job<WaNotificationJobData>, "data" | "attemptsMade" | "opts">
): Promise<void> {
  const pool = getPgPool()
  const { logId, provider, sendInput } = job.data
  const attemptNumber = (job.attemptsMade ?? 0) + 1
  const maxAttempts = job.opts?.attempts ?? WA_MAX_ATTEMPTS

  await pool.query(
    `UPDATE interdispo_notification_logs
     SET status = 'processing',
         attempt_count = $2,
         updated_at = NOW()
     WHERE id = $1`,
    [logId, attemptNumber]
  )

  try {
    const adapter = getWhatsAppProvider(provider)
    const sendResult = await adapter.sendMessage(sendInput)

    await pool.query(
      `UPDATE interdispo_notification_logs
       SET status = 'sent',
           provider_message_id = $2,
           provider_response = $3::jsonb,
           error_message = NULL,
           sent_at = NOW(),
           updated_at = NOW()
       WHERE id = $1`,
      [logId, sendResult.messageId, JSON.stringify(sendResult.rawResponse ?? null)]
    )
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err)
    const isPermanent = err instanceof WhatsAppSendError && !err.retryable
    const isExhausted = attemptNumber >= maxAttempts
    const nextStatus = isPermanent || isExhausted ? "failed" : "retrying"

    await pool.query(
      `UPDATE interdispo_notification_logs
       SET status = $2,
           error_message = $3,
           updated_at = NOW()
       WHERE id = $1`,
      [logId, nextStatus, errMsg.slice(0, 1000)]
    )

    if (isPermanent) {
      throw new UnrecoverableError(errMsg)
    }
    throw err
  }
}

/** Starts the lazy singleton BullMQ Worker with concurrency and rate limiting. */
export function ensureWaNotificationWorker(): Worker<WaNotificationJobData> | null {
  if (process.env.WA_DISABLE_WORKER === "true" || process.env.MEDUSA_WORKER_MODE === "server") {
    return null
  }
  if (!waWorker) {
    const concurrency = Math.max(1, Number(process.env.WA_WORKER_CONCURRENCY) || 2)
    const rateMax = Math.max(1, Number(process.env.WA_WORKER_RATE_MAX) || 10)
    const rateDuration = Math.max(1000, Number(process.env.WA_WORKER_RATE_DURATION_MS) || 60000)

    waWorker = new Worker<WaNotificationJobData>(
      WA_NOTIFICATION_QUEUE_NAME,
      async (job) => runAsJob(WA_NOTIFICATION_QUEUE_NAME, () => processWaNotificationJob(job), job.data.requestId),
      {
        connection: getWaRedisConnection(),
        concurrency,
        limiter: {
          max: rateMax,
          duration: rateDuration,
        },
      }
    )
    waWorker.on("error", (err) => {
      console.error("[wa-worker] Worker error:", err.message)
    })
  }
  return waWorker
}

/** Enqueues a WhatsApp notification job with BullMQ jobId deduplication. */
export async function enqueueWaNotificationJob(
  data: WaNotificationJobData,
  idempotencyKey: string
): Promise<void> {
  const queue = getWaNotificationQueue()
  ensureWaNotificationWorker()
  const sanitizedJobId = idempotencyKey.replace(/:/g, "_")
  await queue.add(WA_PAYMENT_PAID_JOB_NAME, { ...data, requestId: data.requestId ?? getRequestId() }, {
    jobId: sanitizedJobId,
  })
}

/** Closes queue, worker, and Redis connection cleanly (for graceful shutdown/tests). */
export async function closeWaNotificationQueue(): Promise<void> {
  if (waWorker) {
    await waWorker.close()
    waWorker = null
  }
  if (waQueue) {
    await waQueue.close()
    waQueue = null
  }
  if (redisConnection) {
    await redisConnection.quit().catch(() => {})
    redisConnection = null
  }
}
