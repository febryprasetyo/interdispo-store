import { useMemo, useState } from "react"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import { INITIAL_CLAIMS } from "../../components/returns/mock-claims"
import { ReturnQaDetailPanel } from "../../components/returns/return-qa-detail-panel"
import { ReturnsQueueTable } from "../../components/returns/returns-queue-table"
import {
  getReturnStatusBadge,
  type ReturnClaim,
  type ReturnStatus,
} from "../../components/returns/types"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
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
  const [claims, setClaims] = useState<ReturnClaim[]>(INITIAL_CLAIMS)
  const [statusFilter, setStatusFilter] = useState<"all" | ReturnStatus>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(
    INITIAL_CLAIMS[0].id
  )
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
    3: false,
  })
  const [reviewNote, setReviewNote] = useState("")
  const [feedback, setFeedback] = useState<string | null>(null)

  const metrics = useMemo(() => {
    const pending = claims.filter((c) => c.status === "pending_review").length
    const approved = claims.filter((c) => c.status === "approved").length
    const activeValue = claims
      .filter((c) => c.status === "pending_review" || c.status === "approved")
      .reduce((acc, c) => acc + c.claimAmountIdr, 0)
    const videoCompliance = Math.round(
      (claims.filter((c) => c.hasUnboxingVideo).length /
        Math.max(claims.length, 1)) *
        100
    )
    return { pending, approved, activeValue, videoCompliance }
  }, [claims])

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Menunggu Verifikasi",
        value: String(metrics.pending),
        sub: "Antrean pemeriksaan video QA",
        accent: "#d97706",
        icon: <ClockSolid className="w-4 h-4" />,
      },
      {
        label: "Retur Disetujui",
        value: String(metrics.approved),
        sub: "Proses penjemputan / penggantian",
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

  const filteredClaims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return claims.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false
      if (!q) return true
      return (
        c.id.toLowerCase().includes(q) ||
        c.orderNumber.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.sku.toLowerCase().includes(q)
      )
    })
  }, [claims, statusFilter, searchQuery])

  const selectedClaim = useMemo(
    () => claims.find((c) => c.id === selectedClaimId) ?? null,
    [claims, selectedClaimId]
  )

  const handleDecision = (
    claimId: string,
    nextStatus: "approved" | "rejected" | "refunded"
  ) => {
    if (!canApproveRefund) {
      setFeedback(
        "Anda tidak memiliki izin action.approve_refund untuk memproses keputusan retur."
      )
      return
    }
    const defaultNotes: Record<"approved" | "rejected" | "refunded", string> = {
      approved:
        "Video unboxing terverifikasi valid. Retur produk disetujui oleh QA.",
      rejected:
        "Klaim ditolak karena tidak memenuhi persyaratan video unboxing / segel steril.",
      refunded:
        "Refund telah diproses ke metode pembayaran asal melalui Midtrans.",
    }
    const noteToSave = reviewNote.trim() || defaultNotes[nextStatus]
    setClaims((prev) =>
      prev.map((item) =>
        item.id === claimId
          ? { ...item, status: nextStatus, resolutionNote: noteToSave }
          : item
      )
    )
    setReviewNote("")
    setFeedback(
      `Status klaim ${claimId} diperbarui menjadi "${getReturnStatusBadge(nextStatus).label}".`
    )
  }

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Quality Assurance & RMA Produk"
        badgeIcon={<ArrowUturnLeft className="w-4 h-4" />}
        title="Retur & Refund — Klaim Unboxing Video"
        subtitle="Verifikasi klaim retur produk medis dengan kewajiban bukti video unboxing utuh sesuai standar keamanan alat kesehatan Kemenkes RI."
        actions={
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
        }
      />

      {feedback && (
        <AdminFeedbackBanner
          type="info"
          message={feedback}
          onClose={() => setFeedback(null)}
        />
      )}

      <AdminKpiStrip items={kpiItems} columns={4} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <ReturnsQueueTable
          claims={filteredClaims}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          selectedClaimId={selectedClaimId}
          onSelectClaim={setSelectedClaimId}
        />

        <ReturnQaDetailPanel
          claim={selectedClaim}
          checkedSteps={checkedSteps}
          onToggleStep={(idx) =>
            setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
          }
          reviewNote={reviewNote}
          onReviewNoteChange={setReviewNote}
          onDecision={handleDecision}
          canApproveRefund={canApproveRefund}
        />
      </div>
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
