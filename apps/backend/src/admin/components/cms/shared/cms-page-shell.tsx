import { Button } from "@medusajs/ui"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { formatDateTimeId } from "../../../lib/format"
import { AdminFeedbackBanner, AdminPageHeader, AdminStatusBadge, SpinnerIcon } from "../../ui"
import { readPreviewHidden, writePreviewHidden } from "./cms-preferences"
import type { CmsFeedback } from "./use-cms-section"


interface CmsSaveBarProps {
  isDirty: boolean
  saving: boolean
  canEdit: boolean
  onSave: () => void
  onReset: () => void
}

/** Header actions: dirty badge, reset & save (hidden save when read-only). */
export function CmsSaveBar({ isDirty, saving, canEdit, onSave, onReset }: CmsSaveBarProps) {
  return (
    <>
      {canEdit ? (
        <>
          {isDirty ? <AdminStatusBadge tone="warning" label="Belum disimpan" /> : null}
          <Button variant="secondary" size="small" disabled={!isDirty || saving} onClick={onReset}>
            Batalkan
          </Button>
          <Button size="small" disabled={!isDirty || saving} isLoading={saving} onClick={onSave}>
            Simpan &amp; Publikasikan
          </Button>
        </>
      ) : (
        <AdminStatusBadge tone="neutral" label="Mode Baca Saja" />
      )}
    </>
  )
}

interface CmsPageShellProps {
  badge: string
  title: string
  subtitle: string
  icon?: ReactNode
  actions?: ReactNode
  feedback: CmsFeedback | null
  onCloseFeedback: () => void
  canEdit: boolean
  loading: boolean
  loadError: string | null
  onRetry: () => void
  updatedBy?: string | null
  updatedAt?: string | null
  editor: ReactNode
  preview?: ReactNode
}

/** Standard CMS page frame: header, banners, then 7/5 editor-preview grid. */
export function CmsPageShell(props: CmsPageShellProps) {
  const { loading, loadError, canEdit, feedback } = props
  const [previewHidden, setPreviewHidden] = useState(false)
  useEffect(() => {
    try {
      setPreviewHidden(readPreviewHidden(window.localStorage))
    } catch {
      /* storage blocked */
    }
  }, [])
  const headerRef = useRef<HTMLDivElement>(null)
  const [headerHeight, setHeaderHeight] = useState(0)
  useEffect(() => {
    const el = headerRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const update = () => setHeaderHeight(Math.round(el.getBoundingClientRect().height))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const togglePreview = () => {
    const next = !previewHidden
    setPreviewHidden(next)
    try {
      writePreviewHidden(window.localStorage, next)
    } catch {
      /* storage blocked */
    }
  }
  const previewToggle = props.preview ? (
    <Button variant="secondary" size="small" onClick={togglePreview}>
      {previewHidden ? "Tampilkan pratinjau" : "Sembunyikan pratinjau"}
    </Button>
  ) : null
  const headerActions = (
    <>
      {previewToggle}
      {props.actions}
    </>
  )
  return (
    <div className="w-full flex flex-col gap-y-4">
      <div
        ref={headerRef}
        className="sticky top-0 z-20 flex flex-col gap-y-1 pb-2"
        style={{ background: "var(--id-surface)", borderBottom: "1px solid var(--id-border)" }}
      >
        <AdminPageHeader badge={props.badge} badgeIcon={props.icon} title={props.title} subtitle={props.subtitle} actions={headerActions} />
        {props.updatedAt ? (
          <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
            Terakhir diperbarui {formatDateTimeId(props.updatedAt)}
            {props.updatedBy ? ` oleh ${props.updatedBy}` : ""}
          </p>
        ) : null}
      </div>
      {feedback ? <AdminFeedbackBanner type={feedback.type} message={feedback.text} onClose={props.onCloseFeedback} /> : null}
      {!canEdit && !loading ? (
        <AdminFeedbackBanner
          type="info"
          message="Anda hanya punya akses lihat. Untuk mengubah konten, minta izin “Kelola & Publikasikan Tampilan Toko” ke Super Admin."
        />
      ) : null}
      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs" style={{ color: "var(--id-text-muted)" }}>
          <SpinnerIcon className="w-4 h-4 animate-spin" /> Memuat konten storefront...
        </div>
      ) : loadError ? (
        <AdminFeedbackBanner type="error" message={loadError} actionLabel="Coba Lagi" onAction={props.onRetry} />
      ) : props.preview ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className={`${previewHidden ? "xl:col-span-12" : "xl:col-span-7"} flex flex-col gap-5 min-w-0`}>{props.editor}</div>
          <div
            hidden={previewHidden}
            className={`xl:col-span-5 xl:sticky ${previewHidden ? "hidden" : "flex"} flex-col gap-3 min-w-0`}
            style={{ top: headerHeight + 16 }}
          >
            <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--id-text-muted)" }}>
              Pratinjau Storefront
            </span>
            {props.preview}
          </div>
        </div>
      ) : (
        props.editor
      )}
    </div>
  )
}
