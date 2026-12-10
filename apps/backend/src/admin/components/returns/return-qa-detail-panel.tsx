import { formatDateTimeId } from "../../lib/format"
import { AdminPanel, AdminStatusBadge } from "../ui"
import { type ReturnClaimRecord, VIDEO_CHECKLIST_ITEMS } from "./types"

export interface ReturnQaDetailPanelProps {
  claim: ReturnClaimRecord
  checkedSteps: Record<number, boolean>
  onToggleStep: (index: number) => void
  reviewNote: string
  onReviewNoteChange: (note: string) => void
  onDecision: (
    claimId: string,
    nextStatus: "approved" | "rejected" | "refunded"
  ) => void
  canApproveRefund?: boolean
  submitting?: boolean
}

/**
 * Right-column QA verification & refund decision panel for `/app/returns/:id`.
 * Preserves the 4-step Kemenkes QA Verification Checklist, review notes input,
 * and RBAC-gated (`action.approve_refund`) decision actions.
 */
export function ReturnQaDetailPanel({
  claim,
  checkedSteps,
  onToggleStep,
  reviewNote,
  onReviewNoteChange,
  onDecision,
  canApproveRefund = true,
  submitting = false,
}: ReturnQaDetailPanelProps) {
  const checkedCount = VIDEO_CHECKLIST_ITEMS.filter((_, idx) =>
    Boolean(checkedSteps[idx])
  ).length
  const allChecked = checkedCount === VIDEO_CHECKLIST_ITEMS.length

  return (
    <AdminPanel
      title="Checklist Verifikasi QA Kemenkes"
      description="4 langkah verifikasi wajib sebelum keputusan retur & refund"
      actions={
        <AdminStatusBadge
          tone={allChecked ? "success" : "warning"}
          label={`${checkedCount}/${VIDEO_CHECKLIST_ITEMS.length} Langkah`}
        />
      }
    >
      <div className="flex flex-col gap-4">
        {/* 4-Step Kemenkes QA Verification Checklist */}
        <div className="flex flex-col gap-2.5">
          {VIDEO_CHECKLIST_ITEMS.map((item, idx) => (
            <label
              key={item}
              className="flex items-start gap-2.5 rounded-lg p-2.5 text-xs cursor-pointer transition-colors"
              style={{
                backgroundColor: checkedSteps[idx]
                  ? "var(--id-tint)"
                  : "var(--id-surface-subtle)",
                border: "1px solid var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(checkedSteps[idx])}
                onChange={() => onToggleStep(idx)}
                className="mt-0.5 rounded shrink-0"
              />
              <span className="leading-relaxed">
                <span
                  className="font-semibold mr-1"
                  style={{ color: "var(--id-heading)" }}
                >
                  {idx + 1}.
                </span>
                {item}
              </span>
            </label>
          ))}
        </div>

        {/* Review Note Input */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="return-qa-review-note"
            className="text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Catatan Tinjauan QA
          </label>
          <textarea
            id="return-qa-review-note"
            rows={3}
            disabled={!canApproveRefund || submitting}
            value={reviewNote}
            onChange={(e) => onReviewNoteChange(e.target.value)}
            placeholder="Tuliskan hasil verifikasi video unboxing, nomor batch, atau instruksi refund..."
            className="w-full rounded-lg p-2.5 text-xs outline-none resize-none disabled:opacity-60"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          />
        </div>

        {/* Last Saved Review Note */}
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
              <span className="font-semibold">Catatan tersimpan: </span>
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

        {/* RBAC Guard Banner */}
        {!canApproveRefund ? (
          <div
            className="rounded-lg px-3 py-2 text-[11px] font-medium"
            style={{
              backgroundColor: "rgba(217, 119, 6, 0.12)",
              border: "1px solid rgba(217, 119, 6, 0.3)",
              color: "#d97706",
            }}
          >
            Mode baca saja: untuk menyetujui retur, menolak klaim, atau menandai
            refund selesai, Anda memerlukan izin “Setujui Retur, Pembatalan &amp;
            Refund”.
          </div>
        ) : null}

        {/* Decision Buttons */}
        <div className="flex flex-col gap-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!canApproveRefund || submitting}
              title={
                !canApproveRefund
                  ? "Perlu izin “Setujui Retur, Pembatalan & Refund”"
                  : undefined
              }
              onClick={() => onDecision(claim.id, "approved")}
              className="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
              onClick={() => onDecision(claim.id, "rejected")}
              className="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "rgba(220, 38, 38, 0.14)",
                border: "1px solid rgba(220, 38, 38, 0.35)",
                color: "#dc2626",
              }}
            >
              Tolak Klaim
            </button>
          </div>
          <button
            type="button"
            disabled={!canApproveRefund || submitting}
            title={
              !canApproveRefund
                ? "Perlu izin “Setujui Retur, Pembatalan & Refund”"
                : undefined
            }
            onClick={() => onDecision(claim.id, "refunded")}
            className="w-full px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            style={{
              backgroundColor: "var(--id-teal)",
              color: "#ffffff",
            }}
          >
            Tandai Refund Selesai
          </button>
        </div>
      </div>
    </AdminPanel>
  )
}
