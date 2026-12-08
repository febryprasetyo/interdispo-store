import { type Job, Queue, UnrecoverableError, Worker } from "bullmq"
import type { NotificationEventType } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { EmailSendError, type EmailProviderName, type EmailSendInput } from "./email-types"
import { ResendEmailProvider } from "./providers/resend"
import { getWaRedisConnection } from "./queue"
import { getRequestId, runAsJob } from "../observability/request-context"

export const EMAIL_NOTIFICATION_QUEUE_NAME = "interdispo-email-notifications"
export const EMAIL_NOTIFICATION_JOB_NAME = "order-email-notification"
export const EMAIL_MAX_ATTEMPTS = 5

export interface EmailNotificationJobData {
  logId: string
  orderId: string
  displayId: string
  eventType: NotificationEventType
  recipientEmail: string
  provider: EmailProviderName
  sendInput: EmailSendInput
  /** Correlation id of the request that queued this job (A9). */
  requestId?: string
}

let emailQueue: Queue<EmailNotificationJobData> | null = null
let emailWorker: Worker<EmailNotificationJobData> | null = null

/** Returns a lazy singleton BullMQ Queue for Email notifications. */
export function getEmailNotificationQueue(): Queue<EmailNotificationJobData> {
  if (!emailQueue) {
    emailQueue = new Queue<EmailNotificationJobData>(EMAIL_NOTIFICATION_QUEUE_NAME, {
      connection: getWaRedisConnection(),
      defaultJobOptions: {
        attempts: EMAIL_MAX_ATTEMPTS,
        backoff: {
          type: "exponential",
          delay: 5000,
        },
        removeOnComplete: { age: 86400, count: 1000 },
        removeOnFail: { age: 604800, count: 2000 },
      },
    })
  }
  return emailQueue
}

/** Processes a single email notification job and updates `interdispo_notification_logs`. */
export async function processEmailNotificationJob(
  job: Pick<Job<EmailNotificationJobData>, "data" | "attemptsMade" | "opts">
): Promise<void> {
  const pool = getPgPool()
  const { logId, sendInput } = job.data
  const attemptNumber = (job.attemptsMade ?? 0) + 1
  const maxAttempts = job.opts?.attempts ?? EMAIL_MAX_ATTEMPTS

  await pool.query(
    `UPDATE interdispo_notification_logs
     SET status = 'processing',
         attempt_count = $2,
         updated_at = NOW()
     WHERE id = $1`,
    [logId, attemptNumber]
  )

  try {
    const adapter = new ResendEmailProvider()
    const sendResult = await adapter.sendEmail(sendInput)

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
    const isPermanent = err instanceof EmailSendError && !err.retryable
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

/** Ensures the BullMQ email notification worker is started in worker/shared runtime modes. */
export function ensureEmailNotificationWorker(): Worker<EmailNotificationJobData> | null {
  if (process.env.NODE_ENV === "test") {
    return null
  }
  if (process.env.MEDUSA_WORKER_MODE === "server") {
    return null
  }
  if (!emailWorker) {
    emailWorker = new Worker<EmailNotificationJobData>(
      EMAIL_NOTIFICATION_QUEUE_NAME,
      async (job) => {
        await runAsJob(EMAIL_NOTIFICATION_QUEUE_NAME, () => processEmailNotificationJob(job), job.data.requestId)
      },
      {
        connection: getWaRedisConnection(),
        concurrency: 5,
      }
    )

    emailWorker.on("failed", (job, err) => {
      console.error(
        `[email-queue] Job ${job?.id ?? "unknown"} failed (attempt ${job?.attemptsMade ?? 0}):`,
        err.message
      )
    })

    emailWorker.on("error", (err) => {
      console.error("[email-queue] Worker error:", err.message)
    })
  }
  return emailWorker
}

/** Enqueues an email notification job with BullMQ jobId deduplication. */
export async function enqueueEmailNotificationJob(
  data: EmailNotificationJobData,
  idempotencyKey: string
): Promise<void> {
  const queue = getEmailNotificationQueue()
  ensureEmailNotificationWorker()
  const sanitizedJobId = idempotencyKey.replace(/:/g, "_")
  await queue.add(EMAIL_NOTIFICATION_JOB_NAME, { ...data, requestId: data.requestId ?? getRequestId() }, {
    jobId: sanitizedJobId,
    attempts: EMAIL_MAX_ATTEMPTS,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
  })
}

/** Gracefully closes email queue and worker handles. */
export async function closeEmailNotificationQueue(): Promise<void> {
  if (emailWorker) {
    await emailWorker.close()
    emailWorker = null
  }
  if (emailQueue) {
    await emailQueue.close()
    emailQueue = null
  }
}
