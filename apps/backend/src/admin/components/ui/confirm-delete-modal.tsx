import { Button } from "@medusajs/ui"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ui-bg-overlay p-4"
      onClick={() => !loading && onClose()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 text-ui-fg-base shadow-elevation-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-md bg-ui-tag-red-bg p-2 text-ui-tag-red-icon">
            <TrashIcon className="w-5 h-5" />
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <h3 id={titleId} className="text-base font-semibold text-[var(--id-heading)]">
              {title}
            </h3>
            <div className="text-[13px] leading-5 text-ui-fg-subtle">
              {description}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" size="small" disabled={loading} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant="danger" size="small" disabled={loading} onClick={() => void onConfirm()}>
            {loading ? loadingLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
