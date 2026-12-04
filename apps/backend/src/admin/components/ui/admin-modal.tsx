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
 * Accessible modal dialog on Medusa surface tokens (8px radius, 1px border, overlay token).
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ui-bg-overlay p-4"
      onClick={handleBackdropClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${SIZE_CLASSES[size]} overflow-hidden rounded-lg border border-ui-border-base bg-ui-bg-base text-ui-fg-base shadow-elevation-modal ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-ui-border-base px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-[var(--id-heading)]">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-0.5 text-[13px] leading-5 text-ui-fg-subtle">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            disabled={closeDisabled}
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded-md p-1.5 text-ui-fg-muted hover:bg-ui-bg-base-hover hover:text-ui-fg-base disabled:opacity-50"
            aria-label="Tutup modal"
          >
            <XMark className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5">{children}</div>

        {/* Optional Modal Footer */}
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-ui-border-base px-5 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}
