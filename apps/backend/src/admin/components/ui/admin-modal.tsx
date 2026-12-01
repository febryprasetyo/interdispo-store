import type { ReactNode } from "react"
import { useEffect, useId } from "react"
import { XMark } from "./admin-icons"

export type AdminModalSize = "sm" | "md" | "lg" | "xl" | "2xl"

export interface AdminModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  size?: AdminModalSize
  /** Prevent backdrop or Escape close while async actions are running. */
  closeDisabled?: boolean
  closeOnBackdrop?: boolean
  className?: string
}

const SIZE_CLASSES: Record<AdminModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
}

/**
 * Accessible modal dialog styled with Light & Dark Clinical Mode `--id-*` tokens.
 */
export function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "lg",
  closeDisabled = false,
  closeOnBackdrop = true,
  className = "",
}: AdminModalProps) {
  const titleId = useId()

  useEffect(() => {
    if (!open || closeDisabled) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, closeDisabled, onClose])

  if (!open) return null

  const handleBackdropClick = () => {
    if (closeOnBackdrop && !closeDisabled) {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(1, 25, 54, 0.65)" }}
      onClick={handleBackdropClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${SIZE_CLASSES[size]} rounded-2xl overflow-hidden shadow-2xl ${className}`.trim()}
        style={{
          backgroundColor: "var(--id-surface)",
          border: "1px solid var(--id-border)",
          color: "var(--id-text)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className="px-5 py-4 flex items-start justify-between gap-3"
          style={{ borderBottom: "1px solid var(--id-border)" }}
        >
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-bold"
              style={{ color: "var(--id-heading)" }}
            >
              {title}
            </h2>
            {subtitle ? (
              <p
                className="text-xs mt-0.5 leading-relaxed"
                style={{ color: "var(--id-text-muted)" }}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            disabled={closeDisabled}
            onClick={onClose}
            className="p-1.5 rounded-lg cursor-pointer disabled:opacity-50 shrink-0"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              color: "var(--id-text-muted)",
            }}
            aria-label="Tutup modal"
          >
            <XMark className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5">{children}</div>

        {/* Optional Modal Footer */}
        {footer ? (
          <div
            className="px-5 py-3.5 flex items-center justify-end gap-2.5"
            style={{
              borderTop: "1px solid var(--id-border)",
              backgroundColor: "var(--id-surface)",
            }}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}
