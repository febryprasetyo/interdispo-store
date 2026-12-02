import { useMemo, useState } from "react"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  ReturnQaDetailPanel,
  ReturnsQueueTable,
  useAdminReturns,
  VideoPreviewModal,
} from "../../components/returns"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
  ArrowPath,
  ArrowUturnLeft,
  CheckCircleSolid,
  ClockSolid,
  ExclamationCircleSolid,
  ShieldCheck,
} from "../../components/ui"
import { useAdminAccess } from "../../lib/admin-access"
import { formatRupiah } from "../../lib/format"
import "../../styles/interdispo-admin.css"

function ReturnsPageContent() {
  const { can } = useAdminAccess()
  const canApproveRefund = can("action.approve_refund")
  const {
    claims,
    loading,
    submitting,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    selectedClaimId,
    setSelectedClaimId,
    feedback,
    setFeedback,
    refresh,
    processDecision,
  } = useAdminReturns()

  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({
    0: false,
    1: false,
    2: false,
    3: false,
  })
  const [reviewNote, setReviewNote] = useState("")
  const [videoModalOpen, setVideoModalOpen] = useState(false)

  const metrics = useMemo(() => {
    const pending = claims.filter((c) => c.status === "pending_review").length
    const approved = claims.filter((c) => c.status === "approved").length
    const activeValue = claims
      .filter((c) => c.status === "pending_review" || c.status === "approved")
      .reduce((acc, c) => acc + c.refund_amount, 0)
    const withVideo = claims.filter((c) =>
      Boolean(c.unboxing_video_url?.trim())
    ).length
    const videoCompliance =
      claims.length > 0 ? Math.round((withVideo / claims.length) * 100) : 0
    return { pending, approved, activeValue, videoCompliance }
  }, [claims])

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

  const selectedClaim = useMemo(
    () => claims.find((c) => c.id === selectedClaimId) ?? null,
    [claims, selectedClaimId]
  )

  const handleDecision = async (
    claimId: string,
    nextStatus: "approved" | "rejected" | "refunded"
  ) => {
    if (!canApproveRefund) {
      setFeedback({
        type: "error",
        message:
          "Anda belum punya izin “Setujui Retur, Pembatalan & Refund” untuk memproses retur.",
      })
      return
    }
    const ok = await processDecision(claimId, nextStatus, reviewNote)
    if (ok) {
      setReviewNote("")
    }
  }

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Pemeriksaan Kualitas & Retur"
        badgeIcon={<ArrowUturnLeft className="w-4 h-4" />}
        title="Retur & Refund"
        subtitle="Verifikasi klaim retur produk medis dengan kewajiban bukti video unboxing utuh sesuai standar keamanan alat kesehatan Kemenkes RI."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.14)",
                border: "1px solid rgba(255, 255, 255, 0.24)",
                color: "#ffffff",
              }}
            >
              <ArrowPath className="w-3.5 h-3.5" />
              <span>Muat Ulang</span>
            </button>
            <div
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.14)",
                border: "1px solid rgba(255, 255, 255, 0.24)",
                color: "#ffffff",
              }}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>SOP Wajib Video Unboxing Aktif</span>
            </div>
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

      <AdminKpiStrip items={kpiItems} loading={loading && claims.length === 0} columns={4} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <ReturnsQueueTable
          claims={claims}
          loading={loading}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          selectedClaimId={selectedClaimId}
          onSelectClaim={setSelectedClaimId}
          onOpenVideoPreview={(claim) => {
            setSelectedClaimId(claim.id)
            setVideoModalOpen(true)
          }}
        />

        <ReturnQaDetailPanel
          claim={selectedClaim}
          checkedSteps={checkedSteps}
          onToggleStep={(idx) =>
            setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
          }
          reviewNote={reviewNote}
          onReviewNoteChange={setReviewNote}
          onDecision={(claimId, nextStatus) => {
            void handleDecision(claimId, nextStatus)
          }}
          onOpenVideoModal={() => setVideoModalOpen(true)}
          canApproveRefund={canApproveRefund}
          submitting={submitting}
        />
      </div>

      <VideoPreviewModal
        claim={selectedClaim}
        open={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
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
