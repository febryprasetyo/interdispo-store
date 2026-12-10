import { useCallback, useEffect, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import {
  EMPTY_RETURN_COUNTS,
  getReturnStatusMeta,
  type ReturnClaimRecord,
  type ReturnClaimStatus,
  type ReturnListCounts,
} from "./types"

export interface ReturnsFeedback {
  type: "success" | "error" | "info"
  message: string
}

const DEFAULT_DECISION_NOTES: Record<"approved" | "rejected" | "refunded", string> = {
  approved: "Video unboxing terverifikasi valid. Retur produk disetujui oleh QA.",
  rejected:
    "Klaim ditolak karena tidak memenuhi persyaratan video unboxing atau segel steril.",
  refunded: "Refund telah diproses ke metode pembayaran asal pelanggan.",
}

function extractClaimsList(payload: unknown): ReturnClaimRecord[] {
  if (Array.isArray(payload)) {
    return payload as ReturnClaimRecord[]
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>
    if (Array.isArray(obj.claims)) return obj.claims as ReturnClaimRecord[]
    if (Array.isArray(obj.returns)) return obj.returns as ReturnClaimRecord[]
    if (Array.isArray(obj.data)) return obj.data as ReturnClaimRecord[]
  }
  return []
}

function extractCounts(payload: unknown, list: ReturnClaimRecord[]): ReturnListCounts {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>
    if (obj.counts && typeof obj.counts === "object") {
      const c = obj.counts as Partial<ReturnListCounts>
      return {
        all: Number(c.all ?? list.length),
        pending_review: Number(c.pending_review ?? 0),
        approved: Number(c.approved ?? 0),
        rejected: Number(c.rejected ?? 0),
        refunded: Number(c.refunded ?? 0),
      }
    }
  }
  return {
    all: list.length,
    pending_review: list.filter((item) => item.status === "pending_review").length,
    approved: list.filter((item) => item.status === "approved").length,
    rejected: list.filter((item) => item.status === "rejected").length,
    refunded: list.filter((item) => item.status === "refunded").length,
  }
}

function extractSingleClaim(payload: unknown): ReturnClaimRecord | null {
  if (!payload || typeof payload !== "object") return null
  const obj = payload as Record<string, unknown>
  if (obj.claim && typeof obj.claim === "object") {
    return obj.claim as ReturnClaimRecord
  }
  if (obj.return && typeof obj.return === "object") {
    return obj.return as ReturnClaimRecord
  }
  if (typeof obj.id === "string" && typeof obj.status === "string") {
    return obj as unknown as ReturnClaimRecord
  }
  return null
}

async function patchReturnDecision(
  claimId: string,
  nextStatus: "approved" | "rejected" | "refunded",
  note: string
): Promise<{
  ok: boolean
  claim: ReturnClaimRecord | null
  noteToSave: string
  errorMessage?: string
}> {
  const noteToSave = note.trim() || DEFAULT_DECISION_NOTES[nextStatus]
  try {
    const res = await rbacFetch(`/admin/returns/${encodeURIComponent(claimId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        reviewNote: noteToSave,
      }),
    })
    const data = (await res.json().catch(() => ({}))) as { message?: string }
    if (!res.ok) {
      return {
        ok: false,
        claim: null,
        noteToSave,
        errorMessage:
          data.message || `Gagal memperbarui status klaim (HTTP ${res.status}).`,
      }
    }
    return {
      ok: true,
      claim: extractSingleClaim(data),
      noteToSave,
    }
  } catch {
    return {
      ok: false,
      claim: null,
      noteToSave,
      errorMessage: "Terjadi kesalahan jaringan saat memproses keputusan retur.",
    }
  }
}

/**
 * Hook for loading and processing live return claims via `/admin/returns`.
 */
export function useAdminReturns() {
  const [claims, setClaims] = useState<ReturnClaimRecord[]>([])
  const [counts, setCounts] = useState<ReturnListCounts>(EMPTY_RETURN_COUNTS)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [statusFilter, setStatusFilter] = useState<"all" | ReturnClaimStatus>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<ReturnsFeedback | null>(null)

  const fetchClaims = useCallback(
    async (status: "all" | ReturnClaimStatus, q: string) => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (status !== "all") {
          params.set("status", status)
        }
        if (q.trim()) {
          params.set("q", q.trim())
        }
        const qs = params.toString()
        const url = qs ? `/admin/returns?${qs}` : "/admin/returns"
        const res = await rbacFetch(url)
        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as { message?: string }
          setFeedback({
            type: "error",
            message:
              errBody.message ||
              `Gagal memuat daftar klaim retur (HTTP ${res.status}).`,
          })
          return
        }
        const data = (await res.json()) as unknown
        const list = extractClaimsList(data)
        setClaims(list)
        setCounts(extractCounts(data, list))
        setSelectedClaimId((prev) => {
          if (prev && list.some((item) => item.id === prev)) {
            return prev
          }
          return list[0]?.id ?? null
        })
      } catch {
        setFeedback({
          type: "error",
          message: "Gagal memuat klaim retur. Periksa koneksi, lalu coba lagi.",
        })
      } finally {
        setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchClaims(statusFilter, searchQuery)
    }, 200)
    return () => clearTimeout(timer)
  }, [fetchClaims, statusFilter, searchQuery])

  const processDecision = useCallback(
    async (
      claimId: string,
      nextStatus: "approved" | "rejected" | "refunded",
      note: string
    ): Promise<boolean> => {
      setSubmitting(true)
      try {
        const result = await patchReturnDecision(claimId, nextStatus, note)
        if (!result.ok) {
          setFeedback({
            type: "error",
            message: result.errorMessage ?? "Gagal memperbarui status klaim.",
          })
          return false
        }

        const updated = result.claim
        setClaims((prev) =>
          prev.map((item) => {
            if (item.id !== claimId) return item
            if (updated) return updated
            return {
              ...item,
              status: nextStatus,
              review_note: result.noteToSave,
              reviewed_at: new Date().toISOString(),
            }
          })
        )
        setFeedback({
          type: "success",
          message: `Status klaim ${updated?.display_id ?? claimId} diperbarui menjadi "${getReturnStatusMeta(nextStatus).label}".`,
        })
        return true
      } finally {
        setSubmitting(false)
      }
    },
    []
  )

  return {
    claims,
    counts,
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
    refresh: () => void fetchClaims(statusFilter, searchQuery),
    processDecision,
  }
}

/**
 * Hook for loading and processing a single return claim on `/app/returns/:id`.
 * Calls `GET /admin/returns/:id` with a safe fallback to `GET /admin/returns`.
 */
export function useAdminReturnDetail(claimId: string) {
  const [claim, setClaim] = useState<ReturnClaimRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<ReturnsFeedback | null>(null)

  const fetchClaim = useCallback(async () => {
    if (!claimId) {
      setLoading(false)
      setClaim(null)
      return
    }
    setLoading(true)
    try {
      const res = await rbacFetch(`/admin/returns/${encodeURIComponent(claimId)}`)
      if (res.ok) {
        const data = (await res.json()) as unknown
        const found = extractSingleClaim(data)
        if (found) {
          setClaim(found)
          return
        }
      }

      if (res.status === 404 || res.status === 405) {
        const fallbackRes = await rbacFetch("/admin/returns")
        if (fallbackRes.ok) {
          const fallbackData = (await fallbackRes.json()) as unknown
          const list = extractClaimsList(fallbackData)
          const matched = list.find((item) => item.id === claimId) ?? null
          if (matched) {
            setClaim(matched)
            return
          }
        }
      }

      const errBody = (await res.json().catch(() => ({}))) as { message?: string }
      setClaim(null)
      setFeedback({
        type: "error",
        message:
          errBody.message ||
          (res.status === 404
            ? "Klaim retur tidak ditemukan."
            : `Gagal memuat detail klaim retur (HTTP ${res.status}).`),
      })
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal memuat detail klaim retur. Periksa koneksi, lalu coba lagi.",
      })
    } finally {
      setLoading(false)
    }
  }, [claimId])

  useEffect(() => {
    void fetchClaim()
  }, [fetchClaim])

  const processDecision = useCallback(
    async (
      nextStatus: "approved" | "rejected" | "refunded",
      note: string
    ): Promise<boolean> => {
      if (!claimId) return false
      setSubmitting(true)
      try {
        const result = await patchReturnDecision(claimId, nextStatus, note)
        if (!result.ok) {
          setFeedback({
            type: "error",
            message: result.errorMessage ?? "Gagal memperbarui status klaim.",
          })
          return false
        }

        const updated = result.claim
        setClaim((prev) => {
          if (updated) return updated
          if (!prev) return null
          return {
            ...prev,
            status: nextStatus,
            review_note: result.noteToSave,
            reviewed_at: new Date().toISOString(),
          }
        })
        setFeedback({
          type: "success",
          message: `Status klaim ${updated?.display_id ?? claimId} diperbarui menjadi "${getReturnStatusMeta(nextStatus).label}".`,
        })
        return true
      } finally {
        setSubmitting(false)
      }
    },
    [claimId]
  )

  return {
    claim,
    loading,
    submitting,
    feedback,
    setFeedback,
    refresh: () => void fetchClaim(),
    processDecision,
  }
}
