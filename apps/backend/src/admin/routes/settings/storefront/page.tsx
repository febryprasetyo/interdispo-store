import { Button } from "@medusajs/ui"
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
  ArrowUpRightOnBox,
  BuildingStorefront,
  DocumentText,
  ShieldCheck,
} from "../../../components/ui"
import { useAdminAccess } from "../../../lib/admin-access"
import { navigateAdmin } from "../../../lib/admin-navigation"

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
        badge="Tampilan Toko"
        badgeIcon={<BuildingStorefront className="w-4 h-4" />}
        title="Ringkasan Tampilan Toko"
        subtitle="Pusat pengelolaan seluruh konten toko online: banner, promo, kategori, artikel, lokasi & kontak, serta Identitas Toko, SEO & Footer dengan kebijakan global produk (Tab Panduan Penyimpanan & Garansi Video Unboxing)."
        actions={
          <Button variant="secondary" size="small" onClick={() => void load()}>
            <ArrowPath className="w-3.5 h-3.5" />
            Muat Ulang
          </Button>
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
      <button
        type="button"
        onClick={() => navigateAdmin("/app/cms/store-settings")}
        className="w-full text-left rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-colors hover:border-[var(--id-primary)]"
        style={{ backgroundColor: "var(--id-surface)", border: "1px solid var(--id-border)" }}
      >
        <div className="flex items-start gap-3">
          <span
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
            style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)" }}
          >
            <ShieldCheck className="w-4 h-4" />
          </span>
          <div>
            <p className="text-sm font-bold" style={{ color: "var(--id-text)" }}>
              Identitas Toko, SEO &amp; Footer
            </p>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--id-text-muted)" }}>
              Identitas brand, footer, aturan checkout, serta konten global{" "}
              <strong style={{ color: "var(--id-text)" }}>
                Tab Panduan Penyimpanan &amp; Garansi Video Unboxing Produk
              </strong>{" "}
              yang tampil seragam di seluruh halaman produk.
            </p>
            <p className="text-[11px] mt-1.5" style={{ color: "var(--id-teal)" }}>
              Tampil di: Semua Halaman Produk, Checkout &amp; Footer
            </p>
          </div>
        </div>
        <span
          className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0"
          style={{ color: "var(--id-primary)" }}
        >
          Kelola Pengaturan
          <ArrowUpRightOnBox className="w-3.5 h-3.5" />
        </span>
      </button>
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
