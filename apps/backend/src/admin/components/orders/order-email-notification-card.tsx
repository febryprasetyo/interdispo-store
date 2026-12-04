import type {
  NotificationEventType,
  NotificationLogStatus,
  OrderNotificationLogRecord,
  OrderNotificationsResponse,
  ResendEmailNotificationResponse,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useCallback, useEffect, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import { formatDateTimeId, getStatusToneStyle, type StatusTone } from "../../lib/format"
import {
  AdminFeedbackBanner,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  ExclamationCircle,
  SectionCard,
  SpinnerIcon,
} from "../ui"

export interface OrderEmailNotificationCardProps {
  orderId: string
  paymentStatus?: string | null
  hasWaybill?: boolean
}

const STATUS_META: Record<NotificationLogStatus, { label: string; tone: StatusTone }> = {
  sent: { label: "Terkirim", tone: "success" },
  queued: { label: "Dalam Antrean", tone: "info" },
  processing: { label: "Sedang Dikirim", tone: "info" },
  retrying: { label: "Mencoba Ulang", tone: "warning" },
  failed: { label: "Gagal", tone: "danger" },
  skipped: { label: "Dilewati", tone: "neutral" },
}

const EVENT_LABELS: Record<string, string> = {
  payment_paid: "Pembayaran Lunas",
  shipment_dispatched: "Resi & Dikirim Kurir",
}

function StatusIcon({ status }: { status: NotificationLogStatus }) {
  if (status === "sent") {
    return <CheckCircleSolid className="w-3.5 h-3.5 shrink-0" />
  }
  if (status === "failed") {
    return <ExclamationCircle className="w-3.5 h-3.5 shrink-0" />
  }
  if (status === "processing") {
    return <SpinnerIcon className="w-3.5 h-3.5 shrink-0 animate-spin" />
  }
  return <ClockSolid className="w-3.5 h-3.5 shrink-0" />
}

export function OrderEmailNotificationCard({
  orderId,
  paymentStatus: fallbackPaymentStatus,
  hasWaybill: fallbackHasWaybill,
}: OrderEmailNotificationCardProps) {
  const [data, setData] = useState<OrderNotificationsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [resendingEvent, setResendingEvent] = useState<NotificationEventType | null>(null)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info"
    message: string
  } | null>(null)

  const fetchNotifications = useCallback(async () => {
    if (!orderId) return
    setLoading(true)
    try {
      const res = await rbacFetch(
        `/admin/interdispo/orders/${encodeURIComponent(orderId)}/notifications`
      )
      const payload = (await res.json().catch(() => ({}))) as Partial<OrderNotificationsResponse> & {
        message?: string
      }

      if (res.status === 404) {
        setData(null)
        return
      }
      if (!res.ok) {
        throw new Error(payload.message ?? "Gagal memuat riwayat notifikasi email.")
      }

      setData({
        order_id: payload.order_id ?? orderId,
        display_id: payload.display_id,
        is_guest: payload.is_guest,
        payment_status: payload.payment_status,
        has_waybill: payload.has_waybill,
        recipient_email: payload.recipient_email ?? null,
        notifications: Array.isArray(payload.notifications) ? payload.notifications : [],
      })
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal memuat riwayat notifikasi email.",
      })
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    void fetchNotifications()
  }, [fetchNotifications])

  const handleResend = async (eventType: NotificationEventType) => {
    if (!orderId || resendingEvent) return
    setResendingEvent(eventType)
    setFeedback(null)
    try {
      const res = await rbacFetch(
        `/admin/interdispo/orders/${encodeURIComponent(orderId)}/resend-email-notification`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event_type: eventType }),
        }
      )
      const payload = (await res.json().catch(() => ({}))) as Partial<ResendEmailNotificationResponse> & {
        message?: string
      }
      if (!res.ok) {
        throw new Error(payload.message ?? "Gagal mengirim ulang notifikasi email.")
      }
      setFeedback({
        type: "success",
        message: `Antrean kirim ulang email (${EVENT_LABELS[eventType] ?? eventType}) berhasil dibuat.`,
      })
      await fetchNotifications()
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal mengirim ulang notifikasi email.",
      })
    } finally {
      setResendingEvent(null)
    }
  }

  const emailLogs = (data?.notifications ?? []).filter((log) => log.channel === "email")
  const effectivePaymentStatus = data?.payment_status ?? fallbackPaymentStatus
  const effectiveHasWaybill = Boolean(data?.has_waybill ?? fallbackHasWaybill)
  const hasEmail = Boolean(data?.recipient_email)
  const canResendPayment = hasEmail && effectivePaymentStatus === "settlement" && !resendingEvent
  const canResendShipment = hasEmail && effectiveHasWaybill && !resendingEvent

  return (
    <SectionCard
      title="Notifikasi Email (Resend)"
      subtitle={
        data?.recipient_email
          ? `Tujuan: ${data.recipient_email} (${data.is_guest ? "Guest" : "Pelanggan Terdaftar"})`
          : "Alamat email penerima belum tersedia"
      }
      actions={
        <button
          type="button"
          onClick={() => void fetchNotifications()}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors"
          style={{
            borderColor: "var(--id-border)",
            color: "var(--id-text-secondary)",
            backgroundColor: "var(--id-bg-surface)",
          }}
        >
          <ArrowPath className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Segarkan
        </button>
      }
    >
      <div className="space-y-3">
        {feedback ? (
          <AdminFeedbackBanner
            type={feedback.type}
            message={feedback.message}
            onClose={() => setFeedback(null)}
          />
        ) : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canResendPayment}
            onClick={() => void handleResend("payment_paid")}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-45"
            style={{ backgroundColor: "var(--id-accent)" }}
          >
            {resendingEvent === "payment_paid" ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : null}
            Kirim Ulang Konfirmasi Bayar
          </button>

          <button
            type="button"
            disabled={!canResendShipment}
            onClick={() => void handleResend("shipment_dispatched")}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium disabled:opacity-45"
            style={{
              borderColor: "var(--id-border)",
              color: "var(--id-text-primary)",
              backgroundColor: "var(--id-bg-surface)",
            }}
          >
            {resendingEvent === "shipment_dispatched" ? (
              <SpinnerIcon className="w-3.5 h-3.5 animate-spin" />
            ) : null}
            Kirim Ulang Info Resi
          </button>
        </div>

        {emailLogs.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
            Belum ada riwayat pengiriman email untuk pesanan ini.
          </p>
        ) : (
          <div className="space-y-2">
            {emailLogs.map((log: OrderNotificationLogRecord) => {
              const meta = STATUS_META[log.status] ?? { label: log.status, tone: "neutral" as StatusTone }
              const toneStyle = getStatusToneStyle(meta.tone)
              return (
                <div
                  key={log.id}
                  className="rounded-lg border p-2.5 text-xs space-y-1"
                  style={{
                    borderColor: "var(--id-border)",
                    backgroundColor: "var(--id-bg-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold" style={{ color: "var(--id-text-primary)" }}>
                      {EVENT_LABELS[log.event_type] ?? log.event_type}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                      style={toneStyle}
                    >
                      <StatusIcon status={log.status} />
                      {meta.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                    <span>
                      {log.trigger_source === "admin_resend" ? "Resend Manual" : "Otomatis"} ·{" "}
                      {formatDateTimeId(log.sent_at ?? log.created_at)}
                    </span>
                    <span>Percobaan: {log.attempt_count}/{log.max_attempts ?? 5}</span>
                  </div>
                  {log.error_message ? (
                    <div className="text-[11px]" style={{ color: "var(--id-danger-text, #b91c1c)" }}>
                      {log.error_message}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </SectionCard>
  )
}
