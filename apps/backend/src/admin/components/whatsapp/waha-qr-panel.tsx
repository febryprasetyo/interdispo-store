import type { WahaSessionAction, WahaStatusSnapshot } from "./use-whatsapp-gateway"
import {
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  ExclamationCircle,
  SectionCard,
  SpinnerIcon,
} from "../ui"

interface WahaQrPanelProps {
  snapshot: WahaStatusSnapshot
  readOnly: boolean
  busyAction: WahaSessionAction | "test" | null
  onAction: (action: WahaSessionAction) => void
}

export function formatConnectedPhone(waId?: string | null): string {
  if (!waId) return "-"
  return waId.replace(/@c\.us$/i, "").replace(/@s\.whatsapp\.net$/i, "")
}

export function getWahaStateMeta(status: WahaStatusSnapshot["status"]) {
  switch (status) {
    case "WORKING":
      return {
        label: "Terhubung (WORKING)",
        tone: "bg-[var(--id-success-soft)] text-[var(--id-success)] border-[var(--id-success-border)]",
        Icon: CheckCircleSolid,
      }
    case "SCAN_QR_CODE":
      return {
        label: "Menunggu Scan QR",
        tone: "bg-[var(--id-warning-soft)] text-[var(--id-warning)] border-[var(--id-warning-border)]",
        Icon: ClockSolid,
      }
    case "STARTING":
      return {
        label: "Sedang Memulai...",
        tone: "bg-[var(--id-primary-soft)] text-[var(--id-primary)] border-[var(--id-border)]",
        Icon: SpinnerIcon,
      }
    case "STOPPED":
      return {
        label: "Berhenti (STOPPED)",
        tone: "bg-[var(--id-surface-muted)] text-[var(--id-text-muted)] border-[var(--id-border)]",
        Icon: ExclamationCircle,
      }
    case "NOT_CONFIGURED":
      return {
        label: "Belum Dikonfigurasi",
        tone: "bg-[var(--id-surface-muted)] text-[var(--id-text-muted)] border-[var(--id-border)]",
        Icon: ExclamationCircle,
      }
    default:
      return {
        label: status === "UNREACHABLE" ? "Tidak Terjangkau" : "Gagal / Terputus",
        tone: "bg-[var(--id-danger-soft)] text-[var(--id-danger)] border-[var(--id-danger-border)]",
        Icon: ExclamationCircle,
      }
  }
}

export function WahaQrPanel({
  snapshot,
  readOnly,
  busyAction,
  onAction,
}: WahaQrPanelProps) {
  const meta = getWahaStateMeta(snapshot.status)
  const StatusIcon = meta.Icon

  return (
    <SectionCard
      title="Status Koneksi & Pairing Nomor WAHA"
      subtitle={`Session aktif: ${snapshot.session} | Provider sistem: ${snapshot.activeProvider.toUpperCase()}`}
    >
      <div className="flex flex-col gap-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--id-border)] bg-[var(--id-surface-muted)] px-4 py-3">
          <div className="flex flex-col gap-y-1">
            <span className="text-xs font-medium text-[var(--id-text-muted)]">
              Status Gateway
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold w-fit ${meta.tone}`}
            >
              <StatusIcon className="w-3.5 h-3.5" />
              {meta.label}
            </span>
          </div>

          <div className="flex flex-col gap-y-1 text-right">
            <span className="text-xs font-medium text-[var(--id-text-muted)]">
              Nomor WhatsApp Terpasang
            </span>
            <span className="text-sm font-semibold text-[var(--id-heading)] font-mono">
              {snapshot.me
                ? `+${formatConnectedPhone(snapshot.me.id)}${snapshot.me.pushName ? ` (${snapshot.me.pushName})` : ""}`
                : "Belum terhubung"}
            </span>
          </div>
        </div>

        {snapshot.errorMessage ? (
          <div className="rounded-lg border border-[var(--id-danger-border)] bg-[var(--id-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--id-danger)]">
            {snapshot.errorMessage}
          </div>
        ) : null}

        {snapshot.status === "SCAN_QR_CODE" ? (
          <div className="flex flex-col md:flex-row items-center gap-5 rounded-lg border border-[var(--id-border)] bg-[var(--id-surface)] p-4">
            <div className="flex h-52 w-52 shrink-0 items-center justify-center rounded-lg border border-[var(--id-border)] bg-white p-2">
              {snapshot.qrDataUrl ? (
                <img
                  src={snapshot.qrDataUrl}
                  alt="QR Code Pairing WhatsApp WAHA"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-xs text-[var(--id-text-muted)] text-center px-3">
                  Memuat QR Code...
                </span>
              )}
            </div>
            <div className="flex flex-col gap-y-2 text-xs text-[var(--id-text)]">
              <p className="text-sm font-semibold text-[var(--id-heading)]">
                Scan QR dari Aplikasi WhatsApp
              </p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Buka WhatsApp di ponsel nomor resmi toko.</li>
                <li>Masuk ke menu <strong>Perangkat Tertaut (Linked Devices)</strong>.</li>
                <li>Ketuk <strong>Tautkan Perangkat</strong> lalu arahkan kamera ke QR di samping.</li>
                <li>Halaman ini otomatis memperbarui status setiap 5 detik setelah berhasil terhubung.</li>
              </ol>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={readOnly || busyAction !== null || !snapshot.baseUrlConfigured}
            onClick={() => onAction("start")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--id-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {busyAction === "start" ? <SpinnerIcon className="w-3.5 h-3.5" /> : null}
            Mulai Session / Tampilkan QR
          </button>

          <button
            type="button"
            disabled={readOnly || busyAction !== null || !snapshot.baseUrlConfigured}
            onClick={() => onAction("restart")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--id-border)] bg-[var(--id-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--id-heading)] hover:bg-[var(--id-surface-muted)] disabled:opacity-50"
          >
            <ArrowPath className="w-3.5 h-3.5" />
            {busyAction === "restart" ? "Me-restart..." : "Restart Session"}
          </button>

          <button
            type="button"
            disabled={readOnly || busyAction !== null || !snapshot.baseUrlConfigured}
            onClick={() => onAction("logout")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--id-danger-border)] bg-[var(--id-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--id-danger)] hover:opacity-90 disabled:opacity-50"
          >
            {busyAction === "logout" ? "Memutuskan..." : "Putuskan & Ganti Nomor"}
          </button>
        </div>
      </div>
    </SectionCard>
  )
}
