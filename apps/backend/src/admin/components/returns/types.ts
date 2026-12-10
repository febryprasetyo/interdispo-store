import type {
  ReturnClaimItem,
  ReturnClaimRecord,
  ReturnClaimStatus,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { AdminStatusTone } from "../ui"

export type { ReturnClaimItem, ReturnClaimRecord, ReturnClaimStatus }

export interface ReturnListCounts {
  all: number
  pending_review: number
  approved: number
  rejected: number
  refunded: number
}

export const EMPTY_RETURN_COUNTS: ReturnListCounts = {
  all: 0,
  pending_review: 0,
  approved: 0,
  rejected: 0,
  refunded: 0,
}

export const RETURN_STATUS_TABS: ReadonlyArray<{
  id: "all" | ReturnClaimStatus
  label: string
}> = [
  { id: "all", label: "Semua" },
  { id: "pending_review", label: "Menunggu Tinjauan" },
  { id: "approved", label: "Disetujui" },
  { id: "rejected", label: "Ditolak" },
  { id: "refunded", label: "Refund Selesai" },
]

export const VIDEO_CHECKLIST_ITEMS: string[] = [
  "Video direkam utuh tanpa jeda/potongan sejak paket tersegel.",
  "Label resi pengiriman & nomor pesanan terlihat jelas di kamera.",
  "Kerusakan kemasan steril atau selisih jumlah terlihat langsung.",
  "Nomor Batch/Lot produk sesuai dengan catatan pengiriman gudang.",
]

export interface ReturnStatusBadge {
  label: string
  bg: string
  border: string
  color: string
}

export interface ReturnStatusMeta {
  label: string
  tone: AdminStatusTone
}

export function getReturnStatusMeta(
  status: ReturnClaimStatus
): ReturnStatusMeta {
  switch (status) {
    case "pending_review":
      return { label: "Menunggu Tinjauan", tone: "warning" }
    case "approved":
      return { label: "Disetujui", tone: "info" }
    case "refunded":
      return { label: "Refund Selesai", tone: "success" }
    case "rejected":
      return { label: "Ditolak", tone: "danger" }
  }
}

export function getReturnStatusBadge(
  status: ReturnClaimStatus
): ReturnStatusBadge {
  switch (status) {
    case "pending_review":
      return {
        label: "Menunggu Tinjauan",
        bg: "rgba(217, 119, 6, 0.14)",
        border: "rgba(217, 119, 6, 0.35)",
        color: "#d97706",
      }
    case "approved":
      return {
        label: "Disetujui",
        bg: "var(--id-tint)",
        border: "var(--id-badge-blue-border)",
        color: "var(--id-primary)",
      }
    case "refunded":
      return {
        label: "Refund Selesai",
        bg: "var(--id-badge-teal-bg)",
        border: "var(--id-badge-teal-border)",
        color: "var(--id-teal)",
      }
    case "rejected":
      return {
        label: "Ditolak",
        bg: "rgba(220, 38, 38, 0.14)",
        border: "rgba(220, 38, 38, 0.35)",
        color: "#dc2626",
      }
  }
}

export function formatReturnItemsSummary(items: ReturnClaimItem[]): string {
  if (!Array.isArray(items) || items.length === 0) {
    return "Item klaim tidak tersedia"
  }
  const first = items[0]
  const extra = items.length > 1 ? ` + ${items.length - 1} item lainnya` : ""
  return `${first.title} (${first.quantity}x)${extra}`
}
