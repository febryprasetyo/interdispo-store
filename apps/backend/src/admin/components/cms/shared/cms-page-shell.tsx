import { Button } from "@medusajs/ui"
import type { ReactNode } from "react"
import { formatDateTimeId } from "../../../lib/format"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { AdminFeedbackBanner, AdminPageHeader, AdminStatusBadge, ArrowLeftIcon, SpinnerIcon } from "../../ui"
import type { CmsFeedback } from "./use-cms-section"


interface CmsSaveBarProps {
  isDirty: boolean
  saving: boolean
  canEdit: boolean
  onSave: () => void
  onReset: () => void
}

/** Header actions: back to hub, dirty badge, reset & save (hidden save when read-only). */
export function CmsSaveBar({ isDirty, saving, canEdit, onSave, onReset }: CmsSaveBarProps) {
  return (
    <>
      <Button variant="secondary" size="small" onClick={() => navigateAdmin("/app/settings/storefront")}>
        <ArrowLeftIcon className="w-3.5 h-3.5" />
        Ringkasan
      </Button>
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
  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader badge={props.badge} badgeIcon={props.icon} title={props.title} subtitle={props.subtitle} actions={props.actions} />
      {feedback ? <AdminFeedbackBanner type={feedback.type} message={feedback.text} onClose={props.onCloseFeedback} /> : null}
      {!canEdit && !loading ? (
        <AdminFeedbackBanner
          type="info"
          message="Anda hanya punya akses lihat. Untuk mengubah konten, minta izin “Kelola & Publikasikan Konten Storefront” ke Super Admin."
        />
      ) : null}
      {props.updatedAt ? (
        <p className="text-[11px] -mt-2" style={{ color: "var(--id-text-muted)" }}>
          Terakhir diperbarui {formatDateTimeId(props.updatedAt)}
          {props.updatedBy ? ` oleh ${props.updatedBy}` : ""}
        </p>
      ) : null}
      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs" style={{ color: "var(--id-text-muted)" }}>
          <SpinnerIcon className="w-4 h-4 animate-spin" /> Memuat konten storefront...
        </div>
      ) : loadError ? (
        <AdminFeedbackBanner type="error" message={loadError} actionLabel="Coba Lagi" onAction={props.onRetry} />
      ) : props.preview ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7 flex flex-col gap-5 min-w-0">{props.editor}</div>
          <div className="xl:col-span-5 xl:sticky xl:top-4 flex flex-col gap-3 min-w-0">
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
