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

/** Tone classes map to Medusa tag tokens, so banners match native badges in both modes. */
const TONE_CLASSES: Record<AdminFeedbackType, string> = {
  success: "bg-ui-tag-green-bg border-ui-tag-green-border text-ui-tag-green-text",
  info: "bg-ui-tag-blue-bg border-ui-tag-blue-border text-ui-tag-blue-text",
  warning: "bg-ui-tag-orange-bg border-ui-tag-orange-border text-ui-tag-orange-text",
  error: "bg-ui-tag-red-bg border-ui-tag-red-border text-ui-tag-red-text",
}

/** Inline alert / feedback banner. */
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
      className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium ${TONE_CLASSES[type]} ${className}`.trim()}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {type === "success" ? (
          <CheckCircleSolid className="h-4 w-4 shrink-0" />
        ) : (
          <ExclamationCircle className="h-4 w-4 shrink-0" />
        )}
        <span className="leading-snug">{message}</span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="cursor-pointer rounded-md border border-ui-border-base bg-ui-bg-base px-2.5 py-1 text-xs font-semibold text-ui-fg-base hover:bg-ui-bg-base-hover"
          >
            {actionLabel}
          </button>
        ) : null}

        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded p-1 transition-opacity hover:opacity-80"
            aria-label="Tutup notifikasi"
          >
            <XMark className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  )
}
