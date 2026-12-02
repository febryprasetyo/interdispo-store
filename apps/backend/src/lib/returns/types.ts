import type { ReturnClaimRecord, ReturnClaimStatus } from "@interdispo/shared-types" with { "resolution-mode": "import" }

export const ALLOWED_VIDEO_MIMES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const

export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024 // 50 MB

export class ReturnsError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "ReturnsError"
    this.status = status
    this.code = code
  }
}

export interface ReturnClaimItemInput {
  sku: string
  title?: string
  quantity: number
  batch_number?: string | null
}

export interface CreateReturnClaimInput {
  displayId: string
  contact?: string
  guestToken?: string
  reason: string
  description: string
  unboxingVideoUrl: string
  photoUrls?: string[]
  items: ReturnClaimItemInput[]
}

export interface AdminReturnListCounts {
  all: number
  pending_review: number
  approved: number
  rejected: number
  refunded: number
}

export interface AdminReturnListResponse {
  claims: ReturnClaimRecord[]
  counts: AdminReturnListCounts
}

export interface AdminReturnUpdateInput {
  status: Extract<ReturnClaimStatus, "approved" | "rejected" | "refunded">
  reviewNote?: string
  refundAmount?: number
}
