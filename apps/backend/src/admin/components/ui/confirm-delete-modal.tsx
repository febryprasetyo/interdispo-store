import type { ReactNode } from "react"
import { useEffect, useId } from "react"
import { TrashIcon } from "./admin-icons"

export interface ConfirmDeleteModalProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title?: string
  description: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  loading?: boolean
  loadingLabel?: string
}

/**
 * Reusable destructive confirmation modal for deleting records in Interdispo Admin.
 */
export function ConfirmDeleteModal({
  open,
  onClose,
  onConfirm,
  title = "Hapus Data?",
  description,
  confirmLabel = "Ya, Hapus Data",
  cancelLabel = "Batal",
  loading = false,
  loadingLabel = "Menghapus...",
}: ConfirmDeleteModalProps) {
  const titleId = useId()

  useEffect(() => {
    if (!open || loading) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, loading, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(1, 25, 54, 0.65)" }}
      onClick={() => !loading && onClose()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-2xl p-5 shadow-2xl flex flex-col gap-4"
        style={{
          backgroundColor: "var(--id-surface)",
          border: "1px solid var(--id-border)",
          color: "var(--id-text)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div
            className="p-2 rounded-lg shrink-0"
            style={{
              backgroundColor: "rgba(239, 68, 68, 0.12)",
              color: "#ef4444",
            }}
          >
            <TrashIcon className="w-5 h-5" />
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <h3
              id={titleId}
              className="text-base font-bold"
              style={{ color: "var(--id-heading)" }}
            >
              {title}
            </h3>
            <div
              className="text-xs leading-relaxed"
              style={{ color: "var(--id-text-muted)" }}
            >
              {description}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60"
            style={{
              backgroundColor: "#ef4444",
              color: "#ffffff",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
