import type { ReactNode } from "react"
import { formatDateTimeId } from "../../../lib/format"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { AdminFeedbackBanner, AdminPageHeader, ArrowLeftIcon, SpinnerIcon } from "../../ui"
import type { CmsFeedback } from "./use-cms-section"

const headerBtn = "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"

interface CmsSaveBarProps {
  isDirty: boolean
  saving: boolean
  canEdit: boolean
  onSave: () => void
  onReset: () => void
}

/** Header actions: back to hub, dirty badge, reset & save (hidden save when read-only). */
export function CmsSaveBar({ isDirty, saving, canEdit, onSave, onReset }: CmsSaveBarProps) {
  const ghost = { backgroundColor: "rgba(255, 255, 255, 0.16)", border: "1px solid rgba(255, 255, 255, 0.28)", color: "#ffffff" }
  return (
    <>
      <button type="button" className={headerBtn} style={ghost} onClick={() => navigateAdmin("/app/settings/storefront")}>
        <ArrowLeftIcon className="w-3.5 h-3.5" />
        Ringkasan
      </button>
      {canEdit ? (
        <>
          {isDirty ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold" style={{ backgroundColor: "#fef3c7", color: "#92400e" }}>
              Belum disimpan
            </span>
          ) : null}
          <button type="button" className={headerBtn} style={ghost} disabled={!isDirty || saving} onClick={onReset}>
            Batalkan
          </button>
          <button
            type="button"
            className={headerBtn}
            style={{ backgroundColor: "#ffffff", color: "#01244d" }}
            disabled={!isDirty || saving}
            onClick={onSave}
          >
            {saving ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : null}
            {saving ? "Menyimpan..." : "Simpan & Publikasikan"}
          </button>
        </>
      ) : (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold" style={ghost}>
          Mode Baca Saja
        </span>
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
