import { redactPreview } from "../compliance/redact"
import { getPgPool } from "../db"
import { EMAIL_MAX_ATTEMPTS, enqueueEmailNotificationJob } from "../notifications/email-queue"
import { normalizeIndonesianPhone } from "../notifications/phone-normalizer"
import { resolveWhatsAppProviderName } from "../notifications"
import { WA_MAX_ATTEMPTS, enqueueWaNotificationJob } from "../notifications/queue"
import { buildPointsExpiringEmail, buildPointsExpiringWhatsApp } from "./reminder-templates"
import { getLoyaltyConfig } from "./settings"

/** Reminder goes out once per expiry date, when the batch is at most this many days away. */
export const EXPIRY_REMINDER_DAYS = 14
/** Reminders are only sent between these hours (Asia/Jakarta). */
export const REMINDER_SEND_HOURS = { from: 8, to: 20 } as const

/** Placeholder order fields on outbox rows that are not about an order. */
const OUTBOX_DISPLAY_ID = "POIN-DISPO"

export interface ExpiryReminderCandidate {
  customerId: string
  email: string | null
  phone: string | null
  firstName: string | null
  /** Expiry date in Asia/Jakarta, YYYY-MM-DD: one reminder per (customer, date). */
  expiresOn: string
  expiresAt: string
  points: number
}

export interface ExpiryReminderResult {
  candidates: number
  email: number
  whatsapp: number
  skippedOutsideHours: boolean
}

/** Addresses that can never receive mail: RFC 2606 `.invalid` (test fixtures, erased customers). */
export function isDeliverableEmail(email: string | null): email is string {
  const value = (email ?? "").trim().toLowerCase()
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) && !value.endsWith(".invalid")
}

export function isWithinSendHours(now: Date): boolean {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" }).format(now)
  )
  return hour >= REMINDER_SEND_HOURS.from && hour < REMINDER_SEND_HOURS.to
}

/** Customers with unspent points expiring within the reminder window, one row per expiry date. */
export async function findExpiryReminderCandidates(limit = 200): Promise<ExpiryReminderCandidate[]> {
  const res = await getPgPool().query<{
    customer_id: string
    email: string | null
    phone: string | null
    first_name: string | null
    expires_on: string
    expires_at: Date | string
    points: string
    active_balance: number
  }>(
    `SELECT l.customer_id, c.email, c.phone, c.first_name,
            to_char(l.expires_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS expires_on,
            MIN(l.expires_at) AS expires_at,
            SUM(l.remaining)::text AS points,
            a.active_balance
     FROM interdispo_points_ledger l
     JOIN interdispo_points_account a ON a.customer_id = l.customer_id
     JOIN customer c ON c.id = l.customer_id AND c.has_account = TRUE AND c.deleted_at IS NULL
     WHERE l.status = 'active' AND l.points > 0 AND l.remaining > 0
       AND l.expires_at > NOW() AND l.expires_at <= NOW() + make_interval(days => $1)
     GROUP BY l.customer_id, c.email, c.phone, c.first_name, expires_on, a.active_balance
     ORDER BY MIN(l.expires_at)
     LIMIT $2`,
    [EXPIRY_REMINDER_DAYS, limit]
  )
  return res.rows
    .map((row) => ({
      customerId: row.customer_id,
      email: row.email,
      phone: row.phone,
      firstName: row.first_name,
      expiresOn: row.expires_on,
      expiresAt: new Date(row.expires_at).toISOString(),
      // A clawback debt lowers what can really expire; never remind about more than the balance.
      points: Math.max(0, Math.min(Number(row.points), Number(row.active_balance))),
    }))
    .filter((row) => row.points > 0)
}

/** Inserts the outbox row once per key; returns its id, or null when it already exists. */
async function insertOutboxRow(params: {
  customerId: string
  channel: "email" | "whatsapp"
  provider: string
  recipientEmail: string | null
  recipientPhone: string | null
  idempotencyKey: string
  maxAttempts: number
  preview: Record<string, unknown>
}): Promise<string | null> {
  const res = await getPgPool().query<{ id: string }>(
    `INSERT INTO interdispo_notification_logs (
       order_id, display_id, recipient_scope, event_type, channel, trigger_source, provider,
       recipient_phone, recipient_email, idempotency_key, status, attempt_count, max_attempts, payload_preview
     )
     VALUES ($1, $2, 'customer', 'points_expiring', $3, 'job', $4, $5, $6, $7, 'queued', 0, $8, $9::jsonb)
     ON CONFLICT (idempotency_key) DO NOTHING
     RETURNING id`,
    [
      params.customerId,
      OUTBOX_DISPLAY_ID,
      params.channel,
      params.provider,
      params.recipientPhone,
      params.recipientEmail,
      params.idempotencyKey,
      params.maxAttempts,
      JSON.stringify(redactPreview(params.preview)),
    ]
  )
  return res.rows[0]?.id ?? null
}

async function markFailed(logId: string, err: unknown): Promise<void> {
  const message = err instanceof Error ? err.message : String(err)
  await getPgPool().query(
    `UPDATE interdispo_notification_logs SET status = 'failed', error_message = $2, updated_at = NOW() WHERE id = $1`,
    [logId, message.slice(0, 1000)]
  )
}

/**
 * Queues "points expiring" reminders through the existing email/WhatsApp outbox, once per
 * customer and expiry date (idempotency key). WhatsApp to members follows ENABLE_CUSTOMER_WA_NOTIF
 * and is skipped on the Meta provider, which only has the order template.
 */
export async function sendExpiryReminders(now = new Date()): Promise<ExpiryReminderResult> {
  const result: ExpiryReminderResult = { candidates: 0, email: 0, whatsapp: 0, skippedOutsideHours: false }
  if (!isWithinSendHours(now)) {
    result.skippedOutsideHours = true
    return result
  }
  const { settings, programLabel } = await getLoyaltyConfig()
  if (!settings.pointsEnabled) return result

  const candidates = await findExpiryReminderCandidates()
  result.candidates = candidates.length
  const waProvider = resolveWhatsAppProviderName()
  const waAllowed = process.env.ENABLE_CUSTOMER_WA_NOTIF === "true" && waProvider !== "meta"

  for (const c of candidates) {
    const ctx = {
      customerName: c.firstName,
      points: c.points,
      pointValueRupiah: settings.pointValueRupiah,
      expiresAt: c.expiresAt,
      programLabel,
    }
    const preview = { points: c.points, expiresOn: c.expiresOn }
    const keyBase = `points_expiring:${c.customerId}:${c.expiresOn}`

    if (isDeliverableEmail(c.email)) {
      const email = c.email.trim()
      const logId = await insertOutboxRow({
        customerId: c.customerId, channel: "email", provider: "resend", recipientEmail: email,
        recipientPhone: null, idempotencyKey: `${keyBase}:email`, maxAttempts: EMAIL_MAX_ATTEMPTS, preview,
      })
      if (logId) {
        const composed = buildPointsExpiringEmail(ctx)
        try {
          await enqueueEmailNotificationJob(
            {
              logId, orderId: c.customerId, displayId: OUTBOX_DISPLAY_ID, eventType: "points_expiring",
              recipientEmail: email, provider: "resend",
              sendInput: { toEmail: email, subject: composed.subject, html: composed.html, text: composed.text },
            },
            `${keyBase}:email`
          )
          result.email += 1
        } catch (err) {
          await markFailed(logId, err)
        }
      }
    }

    if (waAllowed && c.phone) {
      let phone: string | null = null
      try {
        phone = normalizeIndonesianPhone(c.phone)
      } catch {
        phone = null
      }
      if (!phone) continue
      const logId = await insertOutboxRow({
        customerId: c.customerId, channel: "whatsapp", provider: waProvider, recipientEmail: null,
        recipientPhone: phone, idempotencyKey: `${keyBase}:wa`, maxAttempts: WA_MAX_ATTEMPTS, preview,
      })
      if (!logId) continue
      const composed = buildPointsExpiringWhatsApp(ctx)
      try {
        await enqueueWaNotificationJob(
          {
            logId, orderId: c.customerId, displayId: OUTBOX_DISPLAY_ID, recipientPhone: phone, provider: waProvider,
            sendInput: { toPhone: phone, textBody: composed.textBody, templateParams: composed.templateParams },
          },
          `${keyBase}:wa`
        )
        result.whatsapp += 1
      } catch (err) {
        await markFailed(logId, err)
      }
    }
  }
  return result
}
