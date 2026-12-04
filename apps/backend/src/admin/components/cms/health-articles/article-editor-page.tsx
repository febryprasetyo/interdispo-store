import { Button } from "@medusajs/ui"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { RoutePermissionGuard } from "../../rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminPageHeader,
  ArrowLeftIcon,
  DocumentText,
  SpinnerIcon,
  AdminStatusBadge,
} from "../../ui"
import { CmsTextField } from "../shared"
import { ArticleSettingsSidebar } from "./article-settings-sidebar"
import { RichTextEditor } from "./rich-text-editor"
import { useArticleEditor } from "./use-article-editor"


function ArticleEditorContent({ articleId }: { articleId?: string }) {
  const a = useArticleEditor(articleId)
  const disabled = !a.canEdit || a.saving
  const isPublished = a.form.status === "published"

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Berita & Edukasi"
        badgeIcon={<DocumentText className="w-4 h-4" />}
        title={articleId ? a.form.title || "Ubah Artikel" : "Tulis Artikel Baru"}
        subtitle={a.form.slug ? `/edukasi/${a.form.slug}` : "Artikel tampil di /edukasi dan bagian Berita & Edukasi di beranda."}
        actions={
          <>
            <Button variant="secondary" size="small" onClick={() => navigateAdmin("/app/cms/health-articles")}>
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              Daftar Artikel
            </Button>
            {a.canEdit ? (
              <>
                {a.isDirty ? <AdminStatusBadge tone="warning" label="Belum disimpan" /> : null}
                <Button
                  variant="secondary"
                  size="small"
                  disabled={a.saving || a.loading}
                  onClick={() => void a.save(isPublished ? undefined : "draft")}
                >
                  {isPublished ? "Simpan Perubahan" : "Simpan Draf"}
                </Button>
                {!isPublished ? (
                  <Button size="small" disabled={a.saving || a.loading} isLoading={a.saving} onClick={() => void a.save("published")}>
                    Terbitkan
                  </Button>
                ) : null}
              </>
            ) : (
              <AdminStatusBadge tone="neutral" label="Hanya Lihat" />
            )}
          </>
        }
      />

      {a.feedback ? <AdminFeedbackBanner type={a.feedback.type} message={a.feedback.text} onClose={() => a.setFeedback(null)} /> : null}

      {a.loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs" style={{ color: "var(--id-text-muted)" }}>
          <SpinnerIcon className="w-4 h-4 animate-spin" /> Memuat artikel...
        </div>
      ) : a.loadError ? (
        <AdminFeedbackBanner type="error" message={a.loadError} actionLabel="Kembali ke daftar" onAction={() => navigateAdmin("/app/cms/health-articles")} />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
            <input
              value={a.form.title}
              disabled={disabled}
              maxLength={200}
              placeholder="Judul artikel"
              onChange={(e) => a.setTitle(e.target.value)}
              className="w-full bg-transparent text-2xl font-extrabold outline-none px-1 py-2"
              style={{ color: "var(--id-text)", borderBottom: "1px solid var(--id-border)" }}
            />
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3">
              <CmsTextField label="Slug URL" mono value={a.form.slug} disabled={disabled} hint={`/edukasi/${a.form.slug || "..."}`} onChange={a.setSlug} />
              <CmsTextField label="Ringkasan" multiline rows={2} value={a.form.excerpt} maxLength={400} disabled={disabled} onChange={(v) => a.set({ excerpt: v })} />
            </div>
            <RichTextEditor value={a.form.contentHtml ?? ""} onChange={a.setContent} disabled={disabled} />
          </div>
          <div className="xl:col-span-4 flex flex-col gap-4 min-w-0">
            <ArticleSettingsSidebar form={a.form} disabled={disabled} set={a.set} />
          </div>
        </div>
      )}
    </div>
  )
}

/** Full-page article editor used by /app/cms/health-articles/new and /app/cms/health-articles/:id. */
export function ArticleEditorPage({ articleId }: { articleId?: string }) {
  return (
    <RoutePermissionGuard requiredPermission="module.storefront_cms">
      <ArticleEditorContent articleId={articleId} />
    </RoutePermissionGuard>
  )
}
