import { useCallback, useEffect, useState } from "react"
import "../../../styles/interdispo-admin.css"
import { CmsHubGrid } from "../../../components/cms/hub/cms-hub-grid"
import { type CmsOverviewResponse, fetchCmsOverview } from "../../../components/cms/shared"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowPath,
  BuildingStorefront,
  DocumentText,
} from "../../../components/ui"
import { useAdminAccess } from "../../../lib/admin-access"

function StorefrontHubContent() {
  const { can } = useAdminAccess()
  const [overview, setOverview] = useState<CmsOverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setOverview(await fetchCmsOverview())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat ringkasan konten.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const sections = overview?.sections ?? []
  const live = sections.filter((s) => s.isEnabled).length
  const lastUpdated = sections
    .map((s) => s.updatedAt)
    .filter(Boolean)
    .sort()
    .pop()

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Konten Storefront"
        badgeIcon={<BuildingStorefront className="w-4 h-4" />}
        title="Ringkasan Konten Storefront"
        subtitle="Pusat pengelolaan seluruh konten toko online: banner, promo, kategori, artikel, dan informasi lokasi toko. Perubahan langsung tampil di toko online."
        actions={
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.16)", border: "1px solid rgba(255, 255, 255, 0.28)", color: "#ffffff" }}
          >
            <ArrowPath className="w-3.5 h-3.5" />
            Muat Ulang
          </button>
        }
      />
      {error ? <AdminFeedbackBanner type="error" message={error} actionLabel="Coba Lagi" onAction={() => void load()} /> : null}
      {!can("action.manage_storefront_cms") ? (
        <AdminFeedbackBanner type="info" message="Anda bisa melihat semua konten, tetapi belum punya izin untuk menyimpan perubahan." />
      ) : null}
      <AdminKpiStrip
        loading={loading}
        items={[
          { label: "Bagian Aktif", value: `${live}/${sections.length || 7}`, sub: "Bagian konten yang tampil di storefront", accent: "var(--id-primary)", icon: <BuildingStorefront className="w-4 h-4" /> },
          { label: "Artikel Terbit", value: overview?.articles.published ?? 0, sub: `${overview?.articles.draft ?? 0} artikel masih draf`, accent: "var(--id-teal)", icon: <DocumentText className="w-4 h-4" /> },
          { label: "Artikel Unggulan", value: overview?.articles.featured ?? 0, sub: "Tampil di beranda (maks. 3)", accent: "var(--id-primary)", icon: <DocumentText className="w-4 h-4" /> },
          {
            label: "Perubahan Terakhir",
            value: lastUpdated ? new Date(lastUpdated).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "-",
            sub: lastUpdated ? new Date(lastUpdated).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB" : "Belum ada perubahan",
            accent: "var(--id-teal)",
            icon: <ArrowPath className="w-4 h-4" />,
          },
        ]}
      />
      <CmsHubGrid overview={overview} />
    </div>
  )
}

export default function StorefrontSettingsHubPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.storefront_cms">
      <StorefrontHubContent />
    </RoutePermissionGuard>
  )
}
