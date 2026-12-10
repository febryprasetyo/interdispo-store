import { Button } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  getReturnStatusMeta,
  ReturnCustomerOrderPanel,
  ReturnDetailSections,
  ReturnQaDetailPanel,
  useAdminReturnDetail,
  VideoPreviewModal,
} from "../../../components/returns"
import {
  AdminEmptyState,
  AdminFeedbackBanner,
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
  AdminSkeleton,
  AdminStatusBadge,
  ArrowLeft,
  ArrowPath,
  ArrowUpRightOnBox,
  ArrowUturnLeft,
  CheckCircleSolid,
  ClockSolid,
  CreditCard,
  ShieldCheck,
} from "../../../components/ui"
import { useAdminAccess } from "../../../lib/admin-access"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { formatDateId, formatDateTimeId, formatRupiah } from "../../../lib/format"
import "../../../styles/interdispo-admin.css"

function ReturnDetailContent({ claimId }: { claimId: string }) {
  const { can } = useAdminAccess()
  const canApproveRefund = can("action.approve_refund")
  const {
    claim,
    loading,
    submitting,
    feedback,
    setFeedback,
    refresh,
    processDecision,
  } = useAdminReturnDetail(claimId)

  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({
    0: false,
    1: false,
    2: false,
    3: false,
  })
  const [reviewNote, setReviewNote] = useState("")
  const [videoModalOpen, setVideoModalOpen] = useState(false)

  const statusMeta = claim ? getReturnStatusMeta(claim.status) : null
  const hasVideo = Boolean(claim?.unboxing_video_url?.trim())

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    if (!claim || !statusMeta) return []
    return [
      {
        label: "Nilai Refund",
        value: formatRupiah(claim.refund_amount),
        sub: `${claim.items.length} jenis produk diklaim`,
        accent: "var(--id-teal)",
        icon: <CreditCard className="w-4 h-4" />,
      },
      {
        label: "Status Klaim",
        value: statusMeta.label,
        sub: claim.reviewed_at ? `Ditinjau ${formatDateId(claim.reviewed_at)}` : "Menunggu keputusan QA",
        accent: "var(--id-primary)",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Status Bukti Video",
        value: hasVideo ? "Video Tersedia" : "Tidak Ada Video",
        sub: hasVideo ? "Video unboxing terlampir" : "Wajib video unboxing utuh",
        accent: hasVideo ? "#059669" : "#dc2626",
        icon: <ShieldCheck className="w-4 h-4" />,
      },
      {
        label: "Tanggal Pengajuan",
        value: formatDateId(claim.created_at),
        sub: formatDateTimeId(claim.created_at),
        accent: "#d97706",
        icon: <ClockSolid className="w-4 h-4" />,
      },
    ]
  }, [claim, statusMeta, hasVideo])

  const handleDecision = async (
    targetClaimId: string,
    nextStatus: "approved" | "rejected" | "refunded"
  ) => {
    if (!canApproveRefund) {
      setFeedback({
        type: "error",
        message: "Anda belum punya izin “Setujui Retur, Pembatalan & Refund” untuk memproses klaim retur.",
      })
      return
    }
    if (targetClaimId !== claim?.id) return
    const ok = await processDecision(nextStatus, reviewNote)
    if (ok) setReviewNote("")
  }

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        badge="Pemeriksaan QA Retur"
        badgeIcon={<ArrowUturnLeft className="w-4 h-4" />}
        title={claim ? `Klaim ${claim.id}` : "Detail Klaim Retur"}
        subtitle={
          claim
            ? `Pesanan ${claim.display_id} • ${claim.customer_name} • Diajukan ${formatDateTimeId(claim.created_at)}`
            : "Memuat detail klaim retur..."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="transparent" size="small" onClick={() => navigateAdmin("/app/returns")}>
              <ArrowLeft className="w-4 h-4" />
              Kembali
            </Button>
            {claim ? (
              <Button
                variant="secondary"
                size="small"
                onClick={() => navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(claim.order_id)}`)}
              >
                <ArrowUpRightOnBox className="w-4 h-4" />
                Lihat Pesanan {claim.display_id}
              </Button>
            ) : null}
            <Button variant="secondary" size="small" onClick={refresh} disabled={loading}>
              <ArrowPath className="w-3.5 h-3.5" />
              Muat Ulang
            </Button>
          </div>
        }
      />

      {claim && statusMeta ? (
        <div className="flex flex-wrap items-center gap-2 -mt-2">
          <AdminStatusBadge tone={statusMeta.tone} label={statusMeta.label} />
          <AdminStatusBadge
            tone={hasVideo ? "success" : "danger"}
            label={hasVideo ? "Video Unboxing Terlampir" : "Video Unboxing Tidak Tersedia"}
          />
        </div>
      ) : null}

      {feedback ? (
        <AdminFeedbackBanner type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />
      ) : null}

      {loading && !claim ? (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6 flex flex-col gap-3">
          <AdminSkeleton height={24} width="35%" />
          <AdminSkeleton height={16} width="65%" />
          <AdminSkeleton height={16} width="50%" />
        </div>
      ) : claim ? (
        <>
          <AdminKpiStrip items={kpiItems} columns={4} />
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
            <div className="xl:col-span-2">
              <ReturnDetailSections claim={claim} onOpenVideoModal={() => setVideoModalOpen(true)} />
            </div>
            <div className="xl:col-span-1 flex flex-col gap-5">
              <ReturnCustomerOrderPanel claim={claim} />
              <ReturnQaDetailPanel
                claim={claim}
                checkedSteps={checkedSteps}
                onToggleStep={(idx) => setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                reviewNote={reviewNote}
                onReviewNoteChange={setReviewNote}
                onDecision={(id, nextStatus) => {
                  void handleDecision(id, nextStatus)
                }}
                canApproveRefund={canApproveRefund}
                submitting={submitting}
              />
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6">
          <AdminEmptyState
            icon={<ArrowUturnLeft className="w-6 h-6" />}
            title="Klaim retur tidak ditemukan"
            description="Klaim yang Anda cari tidak tersedia atau telah dipindahkan."
            action={
              <Button variant="secondary" size="small" onClick={() => navigateAdmin("/app/returns")}>
                Kembali ke Daftar Retur
              </Button>
            }
          />
        </div>
      )}

      <VideoPreviewModal claim={claim} open={videoModalOpen} onClose={() => setVideoModalOpen(false)} />
    </div>
  )
}

export default function ReturnDetailPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId =
    typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() ?? "" : ""
  return (
    <RoutePermissionGuard requiredPermission="module.returns">
      <ReturnDetailContent claimId={params.id || fallbackId} />
    </RoutePermissionGuard>
  )
}
