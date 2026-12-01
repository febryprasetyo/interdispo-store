export type ReturnStatus = "pending_review" | "approved" | "refunded" | "rejected"

export interface ReturnClaim {
  id: string
  orderNumber: string
  customerName: string
  itemSummary: string
  sku: string
  batchNumber: string
  reason: string
  claimAmountIdr: number
  hasUnboxingVideo: boolean
  videoDuration: string | null
  submittedAt: string
  status: ReturnStatus
  resolutionNote?: string
}

export const RETURN_STATUS_TABS = [
  { id: "all", label: "Semua" },
  { id: "pending_review", label: "Menunggu Verifikasi" },
  { id: "approved", label: "Disetujui" },
  { id: "refunded", label: "Refund Selesai" },
  { id: "rejected", label: "Ditolak" },
] as const

export interface ReturnStatusBadge {
  label: string
  bg: string
  border: string
  color: string
}

export function getReturnStatusBadge(status: ReturnStatus): ReturnStatusBadge {
  switch (status) {
    case "pending_review":
      return {
        label: "Menunggu Verifikasi",
        bg: "rgba(217, 119, 6, 0.14)",
        border: "rgba(217, 119, 6, 0.35)",
        color: "#d97706",
      }
    case "approved":
      return {
        label: "Disetujui (Retur)",
        bg: "rgba(1, 78, 162, 0.14)",
        border: "rgba(29, 114, 216, 0.35)",
        color: "var(--id-primary)",
      }
    case "refunded":
      return {
        label: "Refund Selesai",
        bg: "rgba(16, 185, 129, 0.14)",
        border: "rgba(16, 185, 129, 0.35)",
        color: "#059669",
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
