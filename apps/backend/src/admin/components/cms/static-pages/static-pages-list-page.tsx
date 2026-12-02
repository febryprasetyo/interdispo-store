import { navigateAdmin } from "../../../lib/admin-navigation"
import { RoutePermissionGuard } from "../../rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowLeftIcon,
  ConfirmDeleteModal,
  DocumentText,
  Plus,
} from "../../ui"
import { StaticPagesTable } from "./static-pages-table"
import { useStaticPages } from "./use-static-pages"

function StaticPagesListContent() {
  const s = useStaticPages()
  const ghost = { backgroundColor: "rgba(255, 255, 255, 0.16)", border: "1px solid rgba(255, 255, 255, 0.28)", color: "#ffffff" }

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Konten Storefront"
        badgeIcon={<DocumentText className="w-4 h-4" />}
        title="Halaman Statis (/info/[slug])"
        subtitle="Kelola halaman informasi & kebijakan resmi yang ditautkan dari Footer dan Pusat Bantuan storefront."
        actions={
          <>
            <button type="button" onClick={() => navigateAdmin("/app/cms/store-settings")} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer" style={ghost}>
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              Brand &amp; Footer
            </button>
            <button
              type="button"
              disabled={!s.canEdit}
              onClick={() => navigateAdmin("/app/cms/static-pages/new")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={{ backgroundColor: "#ffffff", color: "#01244d" }}
            >
              <Plus className="w-4 h-4" />
              Buat Halaman
            </button>
          </>
        }
      />

      {s.feedback ? <AdminFeedbackBanner type={s.feedback.type} message={s.feedback.text} onClose={() => s.setFeedback(null)} /> : null}
      {s.loadError ? <AdminFeedbackBanner type="error" message={s.loadError} actionLabel="Coba Lagi" onAction={() => void s.load()} /> : null}
      {!s.canEdit ? <AdminFeedbackBanner type="info" message="Anda memiliki akses lihat saja untuk halaman statis." /> : null}

      <AdminKpiStrip
        loading={s.loading}
        items={[
          { label: "Total Halaman", value: s.stats.total, sub: "Semua status", accent: "var(--id-primary)", icon: <DocumentText className="w-4 h-4" /> },
          { label: "Terbit", value: s.stats.published, sub: "Aktif di /info/[slug]", accent: "var(--id-teal)", icon: <DocumentText className="w-4 h-4" /> },
          { label: "Draf", value: s.stats.draft, sub: "Belum dipublikasikan", accent: "var(--id-primary)", icon: <DocumentText className="w-4 h-4" /> },
        ]}
      />

      <StaticPagesTable
        items={s.filtered}
        loading={s.loading}
        canEdit={s.canEdit}
        busy={s.busy}
        search={s.search}
        onSearch={s.setSearch}
        statusFilter={s.statusFilter}
        onStatusFilter={s.setStatusFilter}
        onEdit={(p) => navigateAdmin(`/app/cms/static-pages/${p.id}`)}
        onDelete={s.setDeleteTarget}
        onTogglePublish={(p) =>
          void s.quickPatch(
            p,
            { status: p.status === "published" ? "draft" : "published" },
            p.status === "published" ? "Halaman dijadikan draf." : "Halaman diterbitkan."
          )
        }
      />

      <ConfirmDeleteModal
        open={Boolean(s.deleteTarget)}
        onClose={() => s.setDeleteTarget(null)}
        onConfirm={s.confirmDelete}
        loading={s.busy}
        title="Hapus Halaman Statis?"
        confirmLabel="Ya, Hapus Halaman"
        description={s.deleteTarget ? <>Halaman <strong>{s.deleteTarget.title}</strong> (/info/{s.deleteTarget.slug}) akan dihapus permanen.</> : null}
      />
    </div>
  )
}

export function StaticPagesListPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.storefront_cms">
      <StaticPagesListContent />
    </RoutePermissionGuard>
  )
}
