import type { CSSProperties } from "react"
import { CheckCircleSolid, ExclamationCircle, XMark } from "./admin-icons"

export type AdminFeedbackType = "success" | "error" | "warning" | "info"

export interface AdminFeedbackBannerProps {
  type: AdminFeedbackType
  message: string
  /** Optional dismiss callback; renders close button when provided. */
  onClose?: () => void
  /** Optional inline action label (e.g. "Coba Lagi"). */
  actionLabel?: string
  onAction?: () => void
  className?: string
}

const TONE_STYLES: Record<AdminFeedbackType, CSSProperties> = {
  success: {
    backgroundColor: "var(--id-badge-teal-bg)",
    border: "1px solid var(--id-badge-teal-border)",
    color: "var(--id-teal)",
  },
  info: {
    backgroundColor: "var(--id-tint)",
    border: "1px solid var(--id-badge-blue-border)",
    color: "var(--id-primary)",
  },
  warning: {
    backgroundColor: "rgba(217, 119, 6, 0.12)",
    border: "1px solid rgba(217, 119, 6, 0.35)",
    color: "#d97706",
  },
  error: {
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    border: "1px solid rgba(239, 68, 68, 0.35)",
    color: "#ef4444",
  },
}

/**
 * Reusable toast / alert feedback banner with Light & Dark Clinical Mode tokens.
 */
export function AdminFeedbackBanner({
  type,
  message,
  onClose,
  actionLabel,
  onAction,
  className = "",
}: AdminFeedbackBannerProps) {
  return (
    <div
      role="alert"
      aria-live="polite"
      className={`rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium ${className}`.trim()}
      style={TONE_STYLES[type]}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {type === "success" ? (
          <CheckCircleSolid className="w-4 h-4 shrink-0" />
        ) : (
          <ExclamationCircle className="w-4 h-4 shrink-0" />
        )}
        <span className="leading-snug">{message}</span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer border"
            style={{
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            {actionLabel}
          </button>
        ) : null}

        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded cursor-pointer hover:opacity-80 transition-opacity"
            style={{ color: "inherit" }}
            aria-label="Tutup notifikasi"
          >
            <XMark className="w-4 h-4" />
          </button>
        ) : null}
      </div>
    </div>
  )
}
