import type {
  NotificationLogStatus,
  OrderNotificationLogRecord,
  OrderNotificationsResponse,
  ResendWaConfirmationResponse,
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

export interface OrderWaNotificationCardProps {
  orderId: string
  paymentStatus?: string | null
}

const STATUS_META: Record<
  NotificationLogStatus,
  { label: string; tone: StatusTone }
> = {
  sent: { label: "Terkirim", tone: "success" },
  queued: { label: "Dalam Antrean", tone: "info" },
  processing: { label: "Sedang Dikirim", tone: "info" },
  retrying: { label: "Mencoba Ulang", tone: "warning" },
  failed: { label: "Gagal", tone: "danger" },
  skipped: { label: "Dilewati", tone: "neutral" },
}

const PROVIDER_LABELS: Record<string, string> = {
  mock: "Mock (Dev)",
  waha: "WAHA",
  meta: "Meta Cloud API",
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

export function OrderWaNotificationCard({
  orderId,
  paymentStatus: fallbackPaymentStatus,
}: OrderWaNotificationCardProps) {
  const [data, setData] = useState<OrderNotificationsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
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
        throw new Error(payload.message ?? "Gagal memuat riwayat notifikasi WhatsApp.")
      }

      setData({
        order_id: payload.order_id ?? orderId,
        display_id: payload.display_id,
        is_guest: payload.is_guest,
        payment_status: payload.payment_status,
        recipient_phone: payload.recipient_phone ?? null,
        notifications: Array.isArray(payload.notifications) ? payload.notifications : [],
      })
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal memuat riwayat notifikasi WhatsApp.",
      })
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    void fetchNotifications()
  }, [fetchNotifications])

  const handleResend = async () => {
    if (!orderId || resending) return
    setResending(true)
    setFeedback(null)
    try {
      const res = await rbacFetch(
        `/admin/interdispo/orders/${encodeURIComponent(orderId)}/resend-wa-confirmation`,
        { method: "POST" }
      )
      const payload = (await res.json().catch(() => ({}))) as Partial<ResendWaConfirmationResponse> & {
        message?: string
      }

      if (!res.ok || !payload.ok) {
        throw new Error(payload.message ?? "Gagal mengantrekan kirim ulang konfirmasi WhatsApp.")
      }

      setFeedback({
        type: "success",
        message: "Konfirmasi WhatsApp berhasil dimasukkan ke antrean pengiriman.",
      })
      await fetchNotifications()
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal mengantrekan kirim ulang konfirmasi WhatsApp.",
      })
    } finally {
      setResending(false)
    }
  }

  const notifications: OrderNotificationLogRecord[] = data?.notifications ?? []
  const latest = notifications[0] ?? null
  const isGuest = data?.is_guest ?? false
  const resolvedPaymentStatus = data?.payment_status ?? fallbackPaymentStatus ?? ""
  const canResend = isGuest && resolvedPaymentStatus === "settlement"
  const latestMeta = latest ? STATUS_META[latest.status] ?? STATUS_META.queued : null

  return (
    <SectionCard
      title="Konfirmasi WhatsApp (Guest)"
      subtitle="Status pengiriman tautan pelacakan pesanan via WhatsApp."
      className="p-4 sm:p-5 space-y-4"
      actions={
        <button
          type="button"
          onClick={() => void fetchNotifications()}
          disabled={loading || !orderId}
          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md cursor-pointer disabled:opacity-50"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
            color: "var(--id-text-muted)",
          }}
        >
          <ArrowPath className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          Muat Ulang
        </button>
      }
    >
      {feedback ? (
        <AdminFeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback(null)}
          className="text-xs px-3 py-2.5"
        />
      ) : null}

      {loading && !data ? (
        <div
          className="py-3 flex items-center justify-center gap-2 text-xs"
          style={{ color: "var(--id-text-muted)" }}
        >
          <SpinnerIcon className="w-3.5 h-3.5 animate-spin" />
          <span>Memuat riwayat notifikasi...</span>
        </div>
      ) : latest && latestMeta ? (
        <div
          className="rounded-lg border p-3 space-y-2 text-xs"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span style={{ color: "var(--id-text-muted)" }}>Status Terakhir</span>
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
              style={getStatusToneStyle(latestMeta.tone)}
            >
              <StatusIcon status={latest.status} />
              {latestMeta.label}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span style={{ color: "var(--id-text-muted)" }}>Nomor Tujuan</span>
            <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
              {latest.recipient_phone || data?.recipient_phone || "—"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span style={{ color: "var(--id-text-muted)" }}>Provider</span>
            <span className="font-medium" style={{ color: "var(--id-text)" }}>
              {PROVIDER_LABELS[latest.provider] ?? latest.provider}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span style={{ color: "var(--id-text-muted)" }}>
              {latest.sent_at ? "Waktu Terkirim" : "Waktu Antre"}
            </span>
            <span style={{ color: "var(--id-text)" }}>
              {formatDateTimeId(latest.sent_at ?? latest.created_at)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span style={{ color: "var(--id-text-muted)" }}>Percobaan</span>
            <span style={{ color: "var(--id-text)" }}>
              {latest.attempt_count} / {latest.max_attempts ?? 5}
            </span>
          </div>

          {latest.error_message ? (
            <div
              className="rounded-md border px-2.5 py-2 text-[11px] break-words"
              style={{
                backgroundColor: "rgba(239, 68, 68, 0.08)",
                borderColor: "rgba(239, 68, 68, 0.3)",
                color: "#ef4444",
              }}
            >
              {latest.error_message}
            </div>
          ) : null}
        </div>
      ) : (
        <div
          className="rounded-lg border px-3 py-2.5 text-xs"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text-muted)",
          }}
        >
          {isGuest
            ? "Belum ada riwayat pengiriman konfirmasi WhatsApp untuk pesanan ini."
            : "Pesanan ini milik akun terdaftar; notifikasi WhatsApp otomatis hanya aktif untuk transaksi guest."}
        </div>
      )}

      {notifications.length > 1 ? (
        <div className="space-y-1.5">
          <p
            className="text-[11px] font-semibold uppercase tracking-wide"
            style={{ color: "var(--id-text-muted)" }}
          >
            Riwayat Sebelumnya ({notifications.length - 1})
          </p>
          <div className="space-y-1">
            {notifications.slice(1, 4).map((item) => {
              const itemMeta = STATUS_META[item.status] ?? STATUS_META.queued
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px]"
                  style={{
                    backgroundColor: "var(--id-surface)",
                    borderColor: "var(--id-border)",
                  }}
                >
                  <span style={{ color: "var(--id-text-muted)" }}>
                    {formatDateTimeId(item.sent_at ?? item.created_at)}
                  </span>
                  <span
                    className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold"
                    style={getStatusToneStyle(itemMeta.tone)}
                  >
                    {itemMeta.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <button
          type="button"
          disabled={!canResend || resending}
          onClick={() => void handleResend()}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            backgroundColor: "var(--id-primary)",
            color: "#ffffff",
          }}
        >
          {resending ? (
            <SpinnerIcon className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ArrowPath className="w-3.5 h-3.5" />
          )}
          {resending ? "Mengirim Ulang..." : "Kirim Ulang Konfirmasi WA"}
        </button>

        {!canResend && data ? (
          <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
            {!isGuest
              ? "Tombol kirim ulang hanya tersedia untuk transaksi guest."
              : "Tombol kirim ulang aktif setelah pembayaran berstatus settlement."}
          </p>
        ) : null}
      </div>
    </SectionCard>
  )
}
