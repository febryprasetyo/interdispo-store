import { Button } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  type ReturnClaimRecord,
  ReturnsQueueTable,
  useAdminReturns,
  VideoPreviewModal,
} from "../../components/returns"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
  AdminStatusBadge,
  ArrowPath,
  ArrowUturnLeft,
  CheckCircleSolid,
  ClockSolid,
  ExclamationCircleSolid,
  ShieldCheck,
} from "../../components/ui"
import { formatRupiah } from "../../lib/format"
import "../../styles/interdispo-admin.css"

function ReturnsPageContent() {
  const {
    claims,
    counts,
    loading,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    feedback,
    setFeedback,
    refresh,
  } = useAdminReturns()

  const [previewClaim, setPreviewClaim] = useState<ReturnClaimRecord | null>(
    null
  )

  const metrics = useMemo(() => {
    const pending =
      statusFilter === "all" && !searchQuery.trim()
        ? counts.pending_review
        : claims.filter((c) => c.status === "pending_review").length
    const approved =
      statusFilter === "all" && !searchQuery.trim()
        ? counts.approved
        : claims.filter((c) => c.status === "approved").length
    const activeValue = claims
      .filter((c) => c.status === "pending_review" || c.status === "approved")
      .reduce((acc, c) => acc + c.refund_amount, 0)
    const withVideo = claims.filter((c) =>
      Boolean(c.unboxing_video_url?.trim())
    ).length
    const videoCompliance =
      claims.length > 0 ? Math.round((withVideo / claims.length) * 100) : 0
    return { pending, approved, activeValue, videoCompliance }
  }, [claims, counts, statusFilter, searchQuery])

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Menunggu Tinjauan",
        value: String(metrics.pending),
        sub: "Antrean pemeriksaan video QA",
        accent: "#d97706",
        icon: <ClockSolid className="w-4 h-4" />,
      },
      {
        label: "Retur Disetujui",
        value: String(metrics.approved),
        sub: "Siap penjemputan / proses refund",
        accent: "var(--id-primary)",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Nilai Klaim Aktif",
        value: formatRupiah(metrics.activeValue),
        sub: "Estimasi potensi refund",
        accent: "var(--id-teal)",
        icon: <ExclamationCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Kepatuhan Video Unboxing",
        value: `${metrics.videoCompliance}%`,
        sub: "Klaim dengan video terlampir",
        accent: "#059669",
        icon: <ShieldCheck className="w-4 h-4" />,
      },
    ],
    [metrics]
  )

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        badge="Pemeriksaan Kualitas & Retur"
        badgeIcon={<ArrowUturnLeft className="w-4 h-4" />}
        title="Retur & Refund"
        subtitle="Verifikasi klaim retur produk medis dengan kewajiban bukti video unboxing utuh sesuai standar keamanan alat kesehatan Kemenkes RI."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AdminStatusBadge
              tone="success"
              label="SOP Wajib Video Unboxing Aktif"
            />
            <Button
              variant="secondary"
              size="small"
              onClick={refresh}
              disabled={loading}
            >
              <ArrowPath className="w-3.5 h-3.5" />
              Muat Ulang
            </Button>
          </div>
        }
      />

      {feedback ? (
        <AdminFeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      ) : null}

      <AdminKpiStrip
        items={kpiItems}
        loading={loading && claims.length === 0}
        columns={4}
      />

      <ReturnsQueueTable
        claims={claims}
        counts={counts}
        loading={loading}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onOpenVideoPreview={(claim) => setPreviewClaim(claim)}
      />

      <VideoPreviewModal
        claim={previewClaim}
        open={Boolean(previewClaim)}
        onClose={() => setPreviewClaim(null)}
      />
    </div>
  )
}

export default function ReturnsPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.returns">
      <ReturnsPageContent />
    </RoutePermissionGuard>
  )
}
