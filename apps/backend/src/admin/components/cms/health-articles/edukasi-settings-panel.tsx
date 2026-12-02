import { AdminFeedbackBanner, SectionCard, SpinnerIcon } from "../../ui"
import { CmsTextField } from "../shared"
import { useEdukasiSettings } from "./use-edukasi-settings"

export function EdukasiSettingsPanel() {
  const s = useEdukasiSettings()
  const disabled = !s.canEdit || s.saving

  if (s.loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-xs" style={{ color: "var(--id-text-muted)" }}>
        <SpinnerIcon className="w-4 h-4 animate-spin" /> Memuat pengaturan halaman edukasi...
      </div>
    )
  }

  if (s.loadError || !s.draft) {
    return (
      <AdminFeedbackBanner
        type="error"
        message={s.loadError ?? "Data pengaturan tidak tersedia."}
        actionLabel="Coba Lagi"
        onAction={() => void s.reload()}
      />
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {s.feedback ? (
        <AdminFeedbackBanner type={s.feedback.type} message={s.feedback.text} onClose={() => s.setFeedback(null)} />
      ) : null}

      <SectionCard
        number={1}
        title="Bagian Berita & Edukasi di Beranda"
        subtitle="Mengatur judul dan tautan blok artikel unggulan pada halaman Beranda."
        actions={
          s.canEdit ? (
            <div className="flex items-center gap-2">
              {s.isDirty ? (
                <button
                  type="button"
                  disabled={s.saving}
                  onClick={s.resetDraft}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45"
                  style={{ backgroundColor: "var(--id-surface-subtle)", border: "1px solid var(--id-border)", color: "var(--id-text)" }}
                >
                  Batalkan
                </button>
              ) : null}
              <button
                type="button"
                disabled={!s.isDirty || s.saving}
                onClick={() => void s.save()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                style={{ backgroundColor: "var(--id-primary)", color: "var(--id-on-primary)" }}
              >
                {s.saving ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : null}
                {s.saving ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            </div>
          ) : null
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CmsTextField
            label="Judul Bagian di Beranda"
            value={s.draft.homepageHeading}
            maxLength={100}
            disabled={disabled}
            onChange={(v) => s.setField({ homepageHeading: v })}
          />
          <CmsTextField
            label="Teks Tombol di Beranda"
            value={s.draft.homepageCtaLabel}
            maxLength={40}
            disabled={disabled}
            onChange={(v) => s.setField({ homepageCtaLabel: v })}
          />
        </div>
      </SectionCard>

      <SectionCard
        number={2}
        title="Header Halaman /edukasi"
        subtitle="Badge, judul utama, dan deskripsi pengantar pada halaman indeks artikel /edukasi."
      >
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <CmsTextField
              label="Badge Halaman"
              value={s.draft.pageBadge}
              maxLength={60}
              disabled={disabled}
              onChange={(v) => s.setField({ pageBadge: v })}
            />
            <CmsTextField
              label="Judul Halaman /edukasi"
              value={s.draft.pageTitle}
              maxLength={120}
              disabled={disabled}
              onChange={(v) => s.setField({ pageTitle: v })}
            />
          </div>
          <CmsTextField
            label="Deskripsi Halaman /edukasi"
            multiline
            rows={3}
            value={s.draft.pageDescription}
            maxLength={320}
            disabled={disabled}
            onChange={(v) => s.setField({ pageDescription: v })}
          />
        </div>
      </SectionCard>

      <SectionCard
        number={3}
        title="Metadata SEO Halaman /edukasi"
        subtitle="Judul dan deskripsi yang tampil di hasil pencarian Google untuk halaman /edukasi."
      >
        <div className="flex flex-col gap-3">
          <CmsTextField
            label="Judul SEO"
            value={s.draft.seoTitle}
            maxLength={160}
            disabled={disabled}
            onChange={(v) => s.setField({ seoTitle: v })}
          />
          <CmsTextField
            label="Deskripsi SEO"
            multiline
            rows={3}
            value={s.draft.seoDescription}
            maxLength={320}
            disabled={disabled}
            onChange={(v) => s.setField({ seoDescription: v })}
          />
        </div>
      </SectionCard>
    </div>
  )
}
