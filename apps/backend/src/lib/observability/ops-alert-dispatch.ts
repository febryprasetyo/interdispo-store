import { ResendEmailProvider, resolveEmailSender } from "../notifications/providers/resend"
import { WahaWhatsAppAdapter } from "../notifications/providers/waha"
import { safeError } from "../safe-error"
import { getOpsRedis } from "./health"

export type AlertSeverity = "warning" | "critical"

export interface OpsAlert {
  /** Stable id used to suppress repeats (e.g. "payment_failures"). */
  key: string
  severity: AlertSeverity
  title: string
  detail: string
}

const SENT_PREFIX = "interdispo:ops:alert_sent"

function cooldownSeconds(): number {
  return Math.max(60, Number(process.env.OPS_ALERT_COOLDOWN_MINUTES || 60) * 60)
}

export function formatAlertText(alert: OpsAlert, env = process.env.APP_ENVIRONMENT || "sandbox"): string {
  const tag = alert.severity === "critical" ? "KRITIS" : "PERINGATAN"
  return `[Interdispo ${env.toUpperCase()}] ${tag}: ${alert.title}\n${alert.detail}`
}

/** Which channels are configured. Every channel is optional; the alert is always logged. */
export function configuredChannels(env: NodeJS.ProcessEnv = process.env): string[] {
  const out: string[] = []
  if (env.OPS_ALERT_TELEGRAM_BOT_TOKEN && env.OPS_ALERT_TELEGRAM_CHAT_ID) out.push("telegram")
  if (env.OPS_ALERT_EMAIL && env.RESEND_API_KEY && resolveEmailSender("account", env)) out.push("email")
  if (env.OPS_ALERT_WA && env.WAHA_BASE_URL) out.push("whatsapp")
  return out
}

async function sendTelegram(text: string): Promise<void> {
  const token = process.env.OPS_ALERT_TELEGRAM_BOT_TOKEN!
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: process.env.OPS_ALERT_TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`telegram ${res.status}`)
}

async function sendEmail(text: string): Promise<void> {
  const recipients = String(process.env.OPS_ALERT_EMAIL).split(",").map((s) => s.trim()).filter(Boolean)
  for (const toEmail of recipients) {
    await new ResendEmailProvider().sendEmail({
      toEmail,
      subject: text.split("\n")[0],
      text,
      html: `<pre style="font-family:monospace;white-space:pre-wrap">${text.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!)}</pre>`,
    })
  }
}

async function sendWhatsApp(text: string): Promise<void> {
  const phones = String(process.env.OPS_ALERT_WA).split(",").map((s) => s.trim()).filter(Boolean)
  for (const toPhone of phones) {
    await new WahaWhatsAppAdapter({ jitterRangeMs: [0, 0] }).sendMessage({
      toPhone,
      textBody: text,
      // WAHA sends textBody as-is; template params only matter for Meta templates.
      templateParams: {
        buyerName: "",
        displayId: "",
        itemSummary: "",
        grossAmountFormatted: "",
        paymentStatusLabel: "",
        magicLinkUrl: "",
        manualTrackingUrl: "",
      },
    })
  }
}

/**
 * Sends an alert to every configured channel, at most once per cooldown window
 * per alert key (shared across processes through Redis). Returns the channels
 * that accepted it, or "suppressed" when it was sent recently.
 */
export async function dispatchOpsAlert(alert: OpsAlert): Promise<string[] | "suppressed"> {
  const redis = getOpsRedis()
  if (redis) {
    try {
      const fresh = await redis.set(`${SENT_PREFIX}:${alert.key}`, String(Date.now()), "EX", cooldownSeconds(), "NX")
      if (fresh !== "OK") return "suppressed"
    } catch {
      // Redis down: send anyway rather than stay silent.
    }
  }

  const text = formatAlertText(alert)
  console.error(`[ops-alert] ${alert.severity} ${alert.key}: ${alert.title} — ${alert.detail}`)

  const delivered: string[] = []
  const senders: Record<string, () => Promise<void>> = {
    telegram: () => sendTelegram(text),
    email: () => sendEmail(text),
    whatsapp: () => sendWhatsApp(text),
  }
  const channels = configuredChannels()
  if (channels.length === 0) {
    console.warn("[ops-alert] no alert channel configured (OPS_ALERT_TELEGRAM_*, OPS_ALERT_EMAIL, OPS_ALERT_WA); logged only")
  }
  for (const channel of channels) {
    try {
      await senders[channel]()
      delivered.push(channel)
    } catch (err) {
      console.error(`[ops-alert] ${channel} delivery failed:`, safeError(err))
    }
  }
  return delivered
}
