import { formatDateTimeId, formatRupiah } from "../../lib/format"
import { MediaPlay } from "../ui"
import {
  getReturnStatusBadge,
  type ReturnClaimRecord,
  VIDEO_CHECKLIST_ITEMS,
} from "./types"

export interface ReturnQaDetailPanelProps {
  claim: ReturnClaimRecord | null
  checkedSteps: Record<number, boolean>
  onToggleStep: (index: number) => void
  reviewNote: string
  onReviewNoteChange: (note: string) => void
  onDecision: (
    claimId: string,
    nextStatus: "approved" | "rejected" | "refunded"
  ) => void
  onOpenVideoModal: () => void
  canApproveRefund?: boolean
  submitting?: boolean
}

/**
 * QA verification & refund decision panel for a selected return claim.
 */
export function ReturnQaDetailPanel({
  claim,
  checkedSteps,
  onToggleStep,
  reviewNote,
  onReviewNoteChange,
  onDecision,
  onOpenVideoModal,
  canApproveRefund = true,
  submitting = false,
}: ReturnQaDetailPanelProps) {
  if (!claim) {
    return (
      <div
        className="rounded-xl p-5 flex items-center justify-center min-h-[320px]"
        style={{
          backgroundColor: "var(--id-surface)",
          border: "1px solid var(--id-border)",
        }}
      >
        <div
          className="text-center text-xs"
          style={{ color: "var(--id-text-muted)" }}
        >
          Pilih salah satu klaim di tabel untuk melakukan verifikasi video
          unboxing.
        </div>
      </div>
    )
  }

  const badge = getReturnStatusBadge(claim.status)
  const hasVideo = Boolean(claim.unboxing_video_url?.trim())

  return (
    <div
      className="rounded-xl p-5 flex flex-col gap-4"
      style={{
        backgroundColor: "var(--id-surface)",
        border: "1px solid var(--id-border)",
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--id-teal)" }}
          >
            Pemeriksaan Klaim Retur
          </span>
          <h2
            className="text-base font-bold mt-0.5 truncate"
            style={{ color: "var(--id-heading)" }}
          >
            {claim.display_id}
          </h2>
          <p
            className="text-xs mt-0.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            Diajukan {formatDateTimeId(claim.created_at)}
          </p>
        </div>
        <span
          className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold"
          style={{
            backgroundColor: badge.bg,
            border: `1px solid ${badge.border}`,
            color: badge.color,
          }}
        >
          {badge.label}
        </span>
      </div>

      {/* Customer & Reason */}
      <div
        className="rounded-lg p-3.5 flex flex-col gap-1.5"
        style={{
          backgroundColor: "var(--id-surface-subtle)",
          border: "1px solid var(--id-border)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            {claim.customer_name}
          </span>
          <span
            className="text-[11px] font-mono"
            style={{ color: "var(--id-text-muted)" }}
          >
            {claim.customer_contact}
          </span>
        </div>
        <div
          className="text-xs font-semibold mt-1"
          style={{ color: "var(--id-primary)" }}
        >
          Alasan: {claim.reason}
        </div>
        {claim.description ? (
          <p
            className="text-xs leading-relaxed"
            style={{ color: "var(--id-text)" }}
          >
            {claim.description}
          </p>
        ) : null}
        <div
          className="text-xs font-mono font-bold pt-1"
          style={{ color: "var(--id-heading)" }}
        >
          Estimasi Refund: {formatRupiah(claim.refund_amount)}
        </div>
      </div>

      {/* Claimed Items */}
      {claim.items.length > 0 ? (
        <div className="space-y-1.5">
          <div
            className="text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Item yang Diklaim ({claim.items.length})
          </div>
          <div className="space-y-1.5">
            {claim.items.map((item, idx) => (
              <div
                key={`${item.sku}-${idx}`}
                className="rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs border"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  borderColor: "var(--id-border)",
                }}
              >
                <div className="min-w-0">
                  <div
                    className="font-semibold truncate"
                    style={{ color: "var(--id-text)" }}
                  >
                    {item.title}
                  </div>
                  <div
                    className="text-[11px] font-mono"
                    style={{ color: "var(--id-text-muted)" }}
                  >
                    {item.sku}
                    {item.batch_number ? ` • Batch ${item.batch_number}` : ""}
                  </div>
                </div>
                <div
                  className="text-right font-mono shrink-0"
                  style={{ color: "var(--id-heading)" }}
                >
                  {item.quantity}x {formatRupiah(item.unit_price)}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Video Unboxing Player */}
      <div
        className="rounded-lg p-3 flex flex-col gap-2.5"
        style={{
          backgroundColor: "var(--id-surface-subtle)",
          border: "1px solid var(--id-border)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs font-semibold flex items-center gap-1.5"
            style={{ color: "var(--id-heading)" }}
          >
            <MediaPlay className="w-4 h-4" />
            Bukti Video Unboxing
          </span>
          {hasVideo ? (
            <button
              type="button"
              onClick={onOpenVideoModal}
              className="text-[11px] font-semibold hover:underline cursor-pointer"
              style={{ color: "var(--id-primary)" }}
            >
              Perbesar Video
            </button>
          ) : null}
        </div>

        {hasVideo ? (
          <video
            key={claim.unboxing_video_url}
            controls
            preload="metadata"
            src={claim.unboxing_video_url}
            className="w-full max-h-52 rounded-lg bg-black object-contain"
          />
        ) : (
          <p className="text-[11px]" style={{ color: "#dc2626" }}>
            Bukti video unboxing tidak dilampirkan. Sesuai SOP produk medis,
            klaim tanpa video unboxing tidak dapat disetujui untuk retur steril.
          </p>
        )}
      </div>

      {/* QA Audit Checklist */}
      <div className="flex flex-col gap-2">
        <div
          className="text-xs font-semibold"
          style={{ color: "var(--id-heading)" }}
        >
          Checklist Audit Unboxing Produk
        </div>
        {VIDEO_CHECKLIST_ITEMS.map((item, idx) => (
          <label
            key={item}
            className="flex items-start gap-2.5 text-xs cursor-pointer"
            style={{ color: "var(--id-text)" }}
          >
            <input
              type="checkbox"
              checked={Boolean(checkedSteps[idx])}
              onChange={() => onToggleStep(idx)}
              className="mt-0.5 rounded"
            />
            <span>{item}</span>
          </label>
        ))}
      </div>

      {/* Review Note */}
      <div className="flex flex-col gap-1.5">
        <label
          className="text-xs font-semibold"
          style={{ color: "var(--id-heading)" }}
        >
          Catatan Hasil Pemeriksaan
        </label>
        <textarea
          rows={2}
          disabled={!canApproveRefund || submitting}
          value={reviewNote}
          onChange={(e) => onReviewNoteChange(e.target.value)}
          placeholder="Tuliskan catatan verifikasi video atau instruksi refund..."
          className="w-full rounded-lg p-2.5 text-xs outline-none resize-none disabled:opacity-60"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
            color: "var(--id-text)",
          }}
        />
      </div>

      {claim.review_note ? (
        <div
          className="rounded-lg p-3 text-xs space-y-1"
          style={{
            backgroundColor: "var(--id-tint)",
            border: "1px solid var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          <div>
            <span className="font-semibold">Catatan terakhir: </span>
            {claim.review_note}
          </div>
          {claim.reviewer_email ? (
            <div
              className="text-[11px] font-mono"
              style={{ color: "var(--id-text-muted)" }}
            >
              Oleh {claim.reviewer_email}
              {claim.reviewed_at
                ? ` • ${formatDateTimeId(claim.reviewed_at)}`
                : ""}
            </div>
          ) : null}
        </div>
      ) : null}

      {!canApproveRefund ? (
        <div
          className="rounded-lg px-3 py-2 text-[11px] font-medium"
          style={{
            backgroundColor: "rgba(217, 119, 6, 0.12)",
            border: "1px solid rgba(217, 119, 6, 0.3)",
            color: "#d97706",
          }}
        >
          Hanya lihat: untuk menyetujui, menolak, atau memproses refund, Anda perlu izin “Setujui Retur, Pembatalan & Refund”.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          disabled={!canApproveRefund || submitting}
          title={
            !canApproveRefund
              ? "Perlu izin “Setujui Retur, Pembatalan & Refund”"
              : undefined
          }
          onClick={() => onDecision(claim.id, "approved")}
          className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor: "var(--id-primary)",
            color: "#ffffff",
          }}
        >
          Setujui Retur
        </button>
        <button
          type="button"
          disabled={!canApproveRefund || submitting}
          title={
            !canApproveRefund
              ? "Perlu izin “Setujui Retur, Pembatalan & Refund”"
              : undefined
          }
          onClick={() => onDecision(claim.id, "refunded")}
          className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor: "var(--id-teal)",
            color: "#ffffff",
          }}
        >
          Proses Refund
        </button>
        <button
          type="button"
          disabled={!canApproveRefund || submitting}
          title={
            !canApproveRefund
              ? "Perlu izin “Setujui Retur, Pembatalan & Refund”"
              : undefined
          }
          onClick={() => onDecision(claim.id, "rejected")}
          className="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor: "rgba(220, 38, 38, 0.14)",
            border: "1px solid rgba(220, 38, 38, 0.35)",
            color: "#dc2626",
          }}
        >
          Tolak
        </button>
      </div>
    </div>
  )
}
