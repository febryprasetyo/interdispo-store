import { Button } from "@medusajs/ui"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { RoutePermissionGuard } from "../../rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminPageHeader,
  ArrowLeftIcon,
  DocumentText,
  SectionCard,
  SpinnerIcon,
  AdminStatusBadge,
} from "../../ui"
import { RichTextEditor } from "../health-articles/rich-text-editor"
import { CmsSelectField, CmsTextField } from "../shared"
import { useStaticPageEditor } from "./use-static-page-editor"


function StaticPageEditorContent({ pageId }: { pageId?: string }) {
  const s = useStaticPageEditor(pageId)
  const disabled = !s.canEdit || s.saving
  const isPublished = s.form.status === "published"

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Halaman Statis"
        badgeIcon={<DocumentText className="w-4 h-4" />}
        title={pageId ? s.form.title || "Ubah Halaman Statis" : "Buat Halaman Statis Baru"}
        subtitle={s.form.slug ? `/info/${s.form.slug}` : "Halaman informasi & kebijakan resmi pada storefront."}
        actions={
          <>
            <Button variant="secondary" size="small" onClick={() => navigateAdmin("/app/cms/static-pages")}>
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              Daftar Halaman
            </Button>
            {s.canEdit ? (
              <>
                {s.isDirty ? <AdminStatusBadge tone="warning" label="Belum disimpan" /> : null}
                <Button
                  variant="secondary"
                  size="small"
                  disabled={s.saving || s.loading}
                  onClick={() => void s.save(isPublished ? undefined : "draft")}
                >
                  {isPublished ? "Simpan Perubahan" : "Simpan Draf"}
                </Button>
                {!isPublished ? (
                  <Button size="small" disabled={s.saving || s.loading} isLoading={s.saving} onClick={() => void s.save("published")}>
                    Terbitkan
                  </Button>
                ) : null}
              </>
            ) : (
              <AdminStatusBadge tone="neutral" label="Mode Baca Saja" />
            )}
          </>
        }
      />

      {s.feedback ? <AdminFeedbackBanner type={s.feedback.type} message={s.feedback.text} onClose={() => s.setFeedback(null)} /> : null}
      {!s.canEdit && !s.loading ? (
        <AdminFeedbackBanner type="info" message="Anda hanya punya akses lihat untuk halaman statis." />
      ) : null}

      {s.loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs" style={{ color: "var(--id-text-muted)" }}>
          <SpinnerIcon className="w-4 h-4 animate-spin" /> Memuat halaman statis...
        </div>
      ) : s.loadError ? (
        <AdminFeedbackBanner type="error" message={s.loadError} actionLabel="Kembali ke daftar" onAction={() => navigateAdmin("/app/cms/static-pages")} />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
            <input
              value={s.form.title}
              disabled={disabled}
              maxLength={200}
              placeholder="Judul halaman (contoh: Kebijakan Retur & Garansi)"
              onChange={(e) => s.setTitle(e.target.value)}
              className="w-full bg-transparent text-2xl font-extrabold outline-none px-1 py-2"
              style={{ color: "var(--id-text)", borderBottom: "1px solid var(--id-border)" }}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <CmsTextField
                label="Slug URL"
                mono
                value={s.form.slug}
                disabled={disabled}
                hint={`/info/${s.form.slug || "..."}`}
                onChange={s.setSlug}
              />
              <CmsTextField
                label="Badge Halaman (opsional)"
                value={s.form.badge ?? ""}
                maxLength={50}
                disabled={disabled}
                placeholder="INFORMASI RESMI"
                onChange={(v) => s.set({ badge: v })}
              />
            </div>
            <RichTextEditor
              value={s.form.contentHtml}
              onChange={(html) => s.setContent(html)}
              disabled={disabled}
              placeholder="Mulai menulis konten halaman informasi..."
            />
          </div>

          <div className="xl:col-span-4 flex flex-col gap-4 min-w-0">
            <SectionCard title="Publikasi" subtitle="Tentukan apakah halaman dapat dibuka di /info/[slug].">
              <div className="flex flex-col gap-3">
                <CmsSelectField
                  label="Status"
                  value={s.form.status}
                  disabled={disabled}
                  options={[
                    { value: "draft", label: "Draf (tidak tampil)" },
                    { value: "published", label: "Terbit (publik)" },
                  ]}
                  onChange={(v) => s.set({ status: v })}
                />
                <div className="rounded-lg p-3 text-xs" style={{ backgroundColor: "var(--id-surface-subtle)", border: "1px solid var(--id-border)", color: "var(--id-text-muted)" }}>
                  URL Storefront: <span className="font-mono font-semibold" style={{ color: "var(--id-text)" }}>/info/{s.form.slug || "..."}</span>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Metadata SEO">
              <div className="flex flex-col gap-3">
                <CmsTextField
                  label="Judul SEO (opsional)"
                  value={s.form.seoTitle ?? ""}
                  maxLength={160}
                  disabled={disabled}
                  onChange={(v) => s.set({ seoTitle: v })}
                />
                <CmsTextField
                  label="Deskripsi SEO (opsional)"
                  multiline
                  rows={3}
                  value={s.form.seoDescription ?? ""}
                  maxLength={320}
                  disabled={disabled}
                  onChange={(v) => s.set({ seoDescription: v })}
                />
              </div>
            </SectionCard>
          </div>
        </div>
      )}
    </div>
  )
}

export function StaticPageEditorPage({ pageId }: { pageId?: string }) {
  return (
    <RoutePermissionGuard requiredPermission="module.storefront_cms">
      <StaticPageEditorContent pageId={pageId} />
    </RoutePermissionGuard>
  )
}
