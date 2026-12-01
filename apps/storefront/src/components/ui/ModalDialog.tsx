"use client"

import { useEffect, useId, type ReactNode } from "react"
import { X } from "lucide-react"

export interface ModalDialogProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  icon?: ReactNode
  headerVariant?: "navy" | "light"
  maxWidthClassName?: string
  closeOnBackdrop?: boolean
  closeOnEscape?: boolean
  children: ReactNode
  footer?: ReactNode
  bodyClassName?: string
}

/**
 * Accessible modal dialog with Escape key, backdrop click, and flat clinical styling.
 */
export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  icon,
  headerVariant = "navy",
  maxWidthClassName = "max-w-md",
  closeOnBackdrop = true,
  closeOnEscape = true,
  children,
  footer,
  bodyClassName = "p-6",
}: ModalDialogProps) {
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    if (!open) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === "Escape") {
        onClose()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, closeOnEscape, onClose])

  if (!open) return null

  const isNavy = headerVariant === "navy"

  return (
    <div
      className="fixed inset-0 z-50 bg-[#01244D]/60 flex items-center justify-center p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={subtitle ? descId : undefined}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className={`w-full ${maxWidthClassName} bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col`}
      >
        <div
          className={
            isNavy
              ? "bg-[#01244D] text-white px-6 py-4 sm:py-5 flex items-center justify-between gap-3 shrink-0"
              : "bg-white border-b border-[#E2E8F0] text-[#01244D] px-6 py-4 flex items-center justify-between gap-3 shrink-0"
          }
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {icon && <span className="shrink-0 mt-0.5">{icon}</span>}
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-bold truncate">
                {title}
              </h2>
              {subtitle && (
                <p
                  id={descId}
                  className={`text-xs mt-0.5 ${
                    isNavy ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className={
              isNavy
                ? "w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                : "w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors shrink-0"
            }
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className={`overflow-y-auto ${bodyClassName}`.trim()}>
          {children}
        </div>

        {footer && (
          <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
