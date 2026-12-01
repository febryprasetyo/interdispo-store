import { formatRupiah } from "../../lib/format"
import { MediaPlay } from "../ui"
import { VIDEO_CHECKLIST_ITEMS } from "./mock-claims"
import type { ReturnClaim } from "./types"

export interface ReturnQaDetailPanelProps {
  claim: ReturnClaim | null
  checkedSteps: Record<number, boolean>
  onToggleStep: (index: number) => void
  reviewNote: string
  onReviewNoteChange: (note: string) => void
  onDecision: (
    claimId: string,
    nextStatus: "approved" | "rejected" | "refunded"
  ) => void
  canApproveRefund?: boolean
}

export function ReturnQaDetailPanel({
  claim,
  checkedSteps,
  onToggleStep,
  reviewNote,
  onReviewNoteChange,
  onDecision,
  canApproveRefund = true,
}: ReturnQaDetailPanelProps) {
  return (
    <div
      className="rounded-xl p-5 flex flex-col gap-4"
      style={{
        backgroundColor: "var(--id-surface)",
        border: "1px solid var(--id-border)",
      }}
    >
      {claim ? (
        <>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--id-teal)" }}
              >
                Panel Verifikasi QA
              </span>
              <h2
                className="text-base font-bold mt-0.5"
                style={{ color: "var(--id-heading)" }}
              >
                {claim.id} ({claim.orderNumber})
              </h2>
              <p
                className="text-xs mt-0.5"
                style={{ color: "var(--id-text-muted)" }}
              >
                Diajukan {claim.submittedAt}
              </p>
            </div>
          </div>

          <div
            className="rounded-lg p-3.5 flex flex-col gap-1.5"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
            }}
          >
            <div
              className="text-xs font-semibold"
              style={{ color: "var(--id-heading)" }}
            >
              Alasan Klaim Pelanggan
            </div>
            <p
              className="text-xs leading-relaxed"
              style={{ color: "var(--id-text)" }}
            >
              {claim.reason}
            </p>
            <div
              className="text-[11px] font-mono pt-1"
              style={{ color: "var(--id-text-muted)" }}
            >
              Batch/Lot: {claim.batchNumber} • Nilai:{" "}
              {formatRupiah(claim.claimAmountIdr)}
            </div>
          </div>

          <div
            className="rounded-lg p-4 flex flex-col items-center justify-center text-center gap-2"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px dashed var(--id-border)",
            }}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: claim.hasUnboxingVideo
                  ? "rgba(4, 137, 135, 0.16)"
                  : "rgba(220, 38, 38, 0.14)",
                color: claim.hasUnboxingVideo ? "var(--id-teal)" : "#dc2626",
              }}
            >
              <MediaPlay className="w-5 h-5" />
            </div>
            <div
              className="text-xs font-semibold"
              style={{ color: "var(--id-heading)" }}
            >
              {claim.hasUnboxingVideo
                ? `Lampiran Video Unboxing (${claim.videoDuration})`
                : "Bukti Video Unboxing Tidak Dilampirkan"}
            </div>
            <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
              {claim.hasUnboxingVideo
                ? "Pemutar media terhubung ke object storage bukti klaim pada integrasi Fase 2."
                : "Sesuai SOP produk medis, klaim tanpa video unboxing tidak dapat disetujui untuk retur steril."}
            </p>
          </div>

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

          <div className="flex flex-col gap-1.5">
            <label
              className="text-xs font-semibold"
              style={{ color: "var(--id-heading)" }}
            >
              Catatan Resolusi QA
            </label>
            <textarea
              rows={2}
              value={reviewNote}
              onChange={(e) => onReviewNoteChange(e.target.value)}
              placeholder="Tuliskan catatan verifikasi video atau instruksi refund..."
              className="w-full rounded-lg p-2.5 text-xs outline-none resize-none"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                border: "1px solid var(--id-border)",
                color: "var(--id-text)",
              }}
            />
          </div>

          {claim.resolutionNote && (
            <div
              className="rounded-lg p-3 text-xs"
              style={{
                backgroundColor: "var(--id-tint)",
                border: "1px solid var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              <span className="font-semibold">Catatan terakhir: </span>
              {claim.resolutionNote}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={!canApproveRefund}
              title={
                !canApproveRefund
                  ? "Memerlukan izin action.approve_refund"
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
              disabled={!canApproveRefund}
              title={
                !canApproveRefund
                  ? "Memerlukan izin action.approve_refund"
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
              disabled={!canApproveRefund}
              title={
                !canApproveRefund
                  ? "Memerlukan izin action.approve_refund"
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
        </>
      ) : (
        <div
          className="py-12 text-center text-xs"
          style={{ color: "var(--id-text-muted)" }}
        >
          Pilih salah satu klaim di tabel untuk melakukan verifikasi video unboxing.
        </div>
      )}
    </div>
  )
}
