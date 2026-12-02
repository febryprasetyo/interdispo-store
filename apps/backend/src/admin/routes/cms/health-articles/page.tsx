import { useState } from "react"
import "../../../styles/interdispo-admin.css"
import { ArticlesTable } from "../../../components/cms/health-articles/articles-table"
import { EdukasiSettingsPanel } from "../../../components/cms/health-articles/edukasi-settings-panel"
import { useHealthArticles } from "../../../components/cms/health-articles/use-health-articles"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowLeftIcon,
  ConfirmDeleteModal,
  DocumentText,
  Plus,
} from "../../../components/ui"

type HealthArticlesTab = "articles" | "settings"

function HealthArticlesContent() {
  const h = useHealthArticles()
  const [activeTab, setActiveTab] = useState<HealthArticlesTab>("articles")
  const ghost = { backgroundColor: "rgba(255, 255, 255, 0.16)", border: "1px solid rgba(255, 255, 255, 0.28)", color: "#ffffff" }

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Konten Storefront"
        badgeIcon={<DocumentText className="w-4 h-4" />}
        title="Berita & Edukasi Kesehatan"
        subtitle="Tulis dan kelola artikel edukasi, serta atur tampilannya di beranda dan halaman /edukasi."
        actions={
          <>
            <button type="button" onClick={() => navigateAdmin("/app/settings/storefront")} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer" style={ghost}>
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              Ringkasan
            </button>
            <button
              type="button"
              disabled={!h.canEdit}
              onClick={() => navigateAdmin("/app/cms/health-articles/new")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={{ backgroundColor: "#ffffff", color: "#01244d" }}
            >
              <Plus className="w-4 h-4" />
              Tulis Artikel
            </button>
          </>
        }
      />

      <div
        className="inline-flex self-start gap-1.5 p-1 rounded-xl"
        style={{ backgroundColor: "var(--id-surface)", border: "1px solid var(--id-border)" }}
        role="tablist"
        aria-label="Tab Berita dan Edukasi"
      >
        {(
          [
            { id: "articles", label: "Daftar Artikel" },
            { id: "settings", label: "Pengaturan Halaman" },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? "var(--id-primary)" : "transparent",
                color: active ? "var(--id-on-primary)" : "var(--id-text-muted)",
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {!h.canEdit ? <AdminFeedbackBanner type="info" message="Anda hanya punya akses lihat untuk Berita & Edukasi." /> : null}

      {activeTab === "settings" ? (
        <EdukasiSettingsPanel />
      ) : (
        <>
          {h.feedback ? <AdminFeedbackBanner type={h.feedback.type} message={h.feedback.text} onClose={() => h.setFeedback(null)} /> : null}
          {h.loadError ? <AdminFeedbackBanner type="error" message={h.loadError} actionLabel="Coba Lagi" onAction={() => void h.load()} /> : null}

          <AdminKpiStrip
            loading={h.loading}
            items={[
              { label: "Total Artikel", value: h.stats.total, sub: "Semua status", accent: "var(--id-primary)", icon: <DocumentText className="w-4 h-4" /> },
              { label: "Terbit", value: h.stats.published, sub: "Tampil di /edukasi", accent: "var(--id-teal)", icon: <DocumentText className="w-4 h-4" /> },
              { label: "Draf", value: h.stats.draft, sub: "Belum dipublikasikan", accent: "var(--id-primary)", icon: <DocumentText className="w-4 h-4" /> },
              { label: "Unggulan Beranda", value: h.stats.featured, sub: "Maks. 3 tampil di beranda", accent: "var(--id-teal)", icon: <DocumentText className="w-4 h-4" /> },
            ]}
          />

          <ArticlesTable
            items={h.filtered}
            tags={h.tags}
            loading={h.loading}
            canEdit={h.canEdit}
            busy={h.busy}
            search={h.search}
            onSearch={h.setSearch}
            statusFilter={h.statusFilter}
            onStatusFilter={h.setStatusFilter}
            tagFilter={h.tagFilter}
            onTagFilter={h.setTagFilter}
            onEdit={(a) => navigateAdmin(`/app/cms/health-articles/${a.id}`)}
            onDelete={h.setDeleteTarget}
            onTogglePublish={(a) =>
              void h.quickPatch(a, { status: a.status === "published" ? "draft" : "published" }, a.status === "published" ? "Artikel dijadikan draf." : "Artikel diterbitkan.")
            }
            onToggleFeatured={(a) => void h.quickPatch(a, { isFeatured: !a.isFeatured }, a.isFeatured ? "Artikel dilepas dari beranda." : "Artikel dijadikan unggulan beranda.")}
          />

          <ConfirmDeleteModal
            open={Boolean(h.deleteTarget)}
            onClose={() => h.setDeleteTarget(null)}
            onConfirm={h.confirmDelete}
            loading={h.busy}
            title="Hapus Artikel?"
            confirmLabel="Ya, Hapus Artikel"
            description={h.deleteTarget ? <>Artikel <strong>{h.deleteTarget.title}</strong> akan dihapus permanen dari storefront.</> : null}
          />
        </>
      )}
    </div>
  )
}

export default function CmsHealthArticlesPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.storefront_cms">
      <HealthArticlesContent />
    </RoutePermissionGuard>
  )
}
