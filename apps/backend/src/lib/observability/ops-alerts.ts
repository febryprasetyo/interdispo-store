import type { Pool } from "pg"
import { getPgPool } from "../db"
import type { OpsAlert } from "./ops-alert-dispatch"
import { countWebhookFailures } from "./webhook-failures"

/**
 * Business-level alert rules (A9). Each rule reads counts only: alert text never
 * contains customer data. Thresholds are env-tunable; defaults suit launch volume.
 */

function num(name: string, fallback: number): number {
  const value = Number(process.env[name])
  return Number.isFinite(value) && value > 0 ? value : fallback
}

export interface OpsThresholds {
  paymentFailedPerHour: number
  paymentAbandonedPerHour: number
  webhookErrors15m: number
  webhookRejected15m: number
  notificationStuckMinutes: number
  notificationStuckCount: number
  notificationFailedPerHour: number
}

export function readThresholds(): OpsThresholds {
  return {
    paymentFailedPerHour: num("OPS_ALERT_PAYMENT_FAILED_PER_HOUR", 5),
    paymentAbandonedPerHour: num("OPS_ALERT_PAYMENT_ABANDONED_PER_HOUR", 30),
    webhookErrors15m: num("OPS_ALERT_WEBHOOK_ERRORS_15M", 3),
    webhookRejected15m: num("OPS_ALERT_WEBHOOK_REJECTED_15M", 10),
    notificationStuckMinutes: num("OPS_ALERT_NOTIFICATION_STUCK_MINUTES", 15),
    notificationStuckCount: num("OPS_ALERT_NOTIFICATION_STUCK_COUNT", 5),
    notificationFailedPerHour: num("OPS_ALERT_NOTIFICATION_FAILED_PER_HOUR", 5),
  }
}

type Db = Pick<Pool, "query">

export async function checkPayments(db: Db, t: OpsThresholds): Promise<OpsAlert[]> {
  const { rows } = await db.query<{ failed: string; abandoned: string; settled: string }>(
    `SELECT
       COUNT(*) FILTER (WHERE transaction_status IN ('deny', 'failure'))::text AS failed,
       COUNT(*) FILTER (WHERE transaction_status IN ('expire', 'cancel'))::text AS abandoned,
       COUNT(*) FILTER (WHERE transaction_status IN ('settlement', 'capture'))::text AS settled
     FROM interdispo_payment_attempts
     WHERE updated_at > NOW() - INTERVAL '60 minutes'`
  )
  const failed = Number(rows[0]?.failed ?? 0)
  const abandoned = Number(rows[0]?.abandoned ?? 0)
  const settled = Number(rows[0]?.settled ?? 0)
  const alerts: OpsAlert[] = []
  if (failed >= t.paymentFailedPerHour) {
    alerts.push({
      key: "payment_failed",
      severity: "critical",
      title: "Lonjakan pembayaran ditolak/gagal",
      detail: `${failed} pembayaran ditolak/gagal (deny/failure) dalam 60 menit terakhir; ${settled} berhasil. Cek status Midtrans dan log webhook.`,
    })
  }
  if (abandoned >= t.paymentAbandonedPerHour) {
    alerts.push({
      key: "payment_abandoned",
      severity: "warning",
      title: "Banyak pesanan tidak dibayar",
      detail: `${abandoned} pembayaran kedaluwarsa/dibatalkan dalam 60 menit terakhir; ${settled} berhasil. Cek halaman pembayaran & channel Midtrans.`,
    })
  }
  return alerts
}

export async function checkWebhooks(
  t: OpsThresholds,
  count: typeof countWebhookFailures = countWebhookFailures
): Promise<OpsAlert[]> {
  const alerts: OpsAlert[] = []
  for (const provider of ["midtrans", "biteship"]) {
    const errors = await count(provider, "error")
    const rejected = await count(provider, "rejected")
    if (errors >= t.webhookErrors15m) {
      alerts.push({
        key: `webhook_error_${provider}`,
        severity: "critical",
        title: `Webhook ${provider} gagal diproses`,
        detail: `${errors} webhook ${provider} dibalas 5xx dalam 15 menit terakhir. Status pesanan bisa tertinggal; cek log backend (cari "[webhooks/${provider}]").`,
      })
    }
    if (rejected >= t.webhookRejected15m) {
      alerts.push({
        key: `webhook_rejected_${provider}`,
        severity: "warning",
        title: `Webhook ${provider} banyak ditolak`,
        detail: `${rejected} webhook ${provider} ditolak (401/404) dalam 15 menit terakhir. Kemungkinan server key/URL salah atau percobaan palsu.`,
      })
    }
  }
  return alerts
}

export async function checkNotifications(db: Db, t: OpsThresholds): Promise<OpsAlert[]> {
  const { rows } = await db.query<{ stuck: string; failed: string }>(
    `SELECT
       COUNT(*) FILTER (WHERE status IN ('queued', 'processing', 'retrying')
                          AND updated_at < NOW() - make_interval(mins => $1))::text AS stuck,
       COUNT(*) FILTER (WHERE status = 'failed' AND updated_at > NOW() - INTERVAL '60 minutes')::text AS failed
     FROM interdispo_notification_logs`,
    [t.notificationStuckMinutes]
  )
  const stuck = Number(rows[0]?.stuck ?? 0)
  const failed = Number(rows[0]?.failed ?? 0)
  const alerts: OpsAlert[] = []
  if (stuck >= t.notificationStuckCount) {
    alerts.push({
      key: "notification_backlog",
      severity: "warning",
      title: "Antrian notifikasi menumpuk",
      detail: `${stuck} notifikasi WA/email tertahan > ${t.notificationStuckMinutes} menit. Cek worker (/health/worker), WAHA, dan Resend.`,
    })
  }
  if (failed >= t.notificationFailedPerHour) {
    alerts.push({
      key: "notification_failed",
      severity: "warning",
      title: "Banyak notifikasi gagal terkirim",
      detail: `${failed} notifikasi gagal dalam 60 menit terakhir. Cek sesi WAHA / kuota Resend di Admin → Notifikasi.`,
    })
  }
  return alerts
}

/** Should be impossible (DB constraint chk_inventory_no_oversell); any hit is critical. */
export async function checkStock(db: Db): Promise<OpsAlert[]> {
  const { rows } = await db.query<{ bad: string }>(
    `SELECT COUNT(*)::text AS bad FROM inventory_level
     WHERE deleted_at IS NULL
       AND (stocked_quantity < 0 OR reserved_quantity < 0 OR reserved_quantity > stocked_quantity)`
  )
  const bad = Number(rows[0]?.bad ?? 0)
  return bad > 0
    ? [{
        key: "stock_negative",
        severity: "critical",
        title: "Stok negatif / reservasi melebihi stok",
        detail: `${bad} baris inventory_level tidak konsisten. Hentikan penjualan item terkait dan jalankan opname; ini seharusnya mustahil.`,
      }]
    : []
}

/** Runs every rule; a failing rule becomes its own alert instead of hiding the rest. */
export async function collectOpsAlerts(db: Db = getPgPool(), t: OpsThresholds = readThresholds()): Promise<OpsAlert[]> {
  const rules: Array<[string, () => Promise<OpsAlert[]>]> = [
    ["payments", () => checkPayments(db, t)],
    ["webhooks", () => checkWebhooks(t)],
    ["notifications", () => checkNotifications(db, t)],
    ["stock", () => checkStock(db)],
  ]
  const out: OpsAlert[] = []
  for (const [name, rule] of rules) {
    try {
      out.push(...(await rule()))
    } catch {
      out.push({
        key: `rule_failed_${name}`,
        severity: "warning",
        title: `Pemeriksaan "${name}" gagal dijalankan`,
        detail: "Query pemantauan error; cek koneksi database dan log worker.",
      })
    }
  }
  return out
}
