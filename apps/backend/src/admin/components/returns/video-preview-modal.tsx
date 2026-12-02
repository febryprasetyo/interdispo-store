import { AdminModal } from "../ui"
import type { ReturnClaimRecord } from "./types"

export interface VideoPreviewModalProps {
  claim: ReturnClaimRecord | null
  open: boolean
  onClose: () => void
}

/**
 * Modal player for reviewing customer unboxing video evidence in full size.
 */
export function VideoPreviewModal({
  claim,
  open,
  onClose,
}: VideoPreviewModalProps) {
  if (!claim) return null

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      size="2xl"
      title={`Bukti Video Unboxing — ${claim.display_id}`}
      subtitle={`${claim.customer_name} • ${claim.reason}`}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          Tutup Pemutar
        </button>
      }
    >
      {claim.unboxing_video_url ? (
        <div className="space-y-3">
          <div
            className="rounded-xl overflow-hidden border"
            style={{
              borderColor: "var(--id-border)",
              backgroundColor: "#000000",
            }}
          >
            <video
              key={claim.unboxing_video_url}
              controls
              preload="metadata"
              src={claim.unboxing_video_url}
              className="w-full max-h-[65vh] object-contain"
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span style={{ color: "var(--id-text-muted)" }}>
              Kontak Pelanggan: {claim.customer_contact}
            </span>
            <a
              href={claim.unboxing_video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold hover:underline"
              style={{ color: "var(--id-primary)" }}
            >
              Buka Video di Tab Baru
            </a>
          </div>
        </div>
      ) : (
        <div
          className="py-10 text-center text-xs"
          style={{ color: "var(--id-text-muted)" }}
        >
          URL video unboxing tidak tersedia untuk klaim ini.
        </div>
      )}
    </AdminModal>
  )
}
