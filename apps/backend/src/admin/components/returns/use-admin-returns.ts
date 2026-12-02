import { useCallback, useEffect, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import {
  getReturnStatusBadge,
  type ReturnClaimRecord,
  type ReturnClaimStatus,
} from "./types"

export interface ReturnsFeedback {
  type: "success" | "error" | "info"
  message: string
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

/**
 * Hook for loading and processing live return claims via `/admin/returns`.
 */
export function useAdminReturns() {
  const [claims, setClaims] = useState<ReturnClaimRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [statusFilter, setStatusFilter] = useState<"all" | ReturnClaimStatus>(
    "all"
  )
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
          const errBody = (await res.json().catch(() => ({}))) as {
            message?: string
          }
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
      const defaultNotes: Record<"approved" | "rejected" | "refunded", string> =
        {
          approved:
            "Video unboxing terverifikasi valid. Retur produk disetujui oleh QA.",
          rejected:
            "Klaim ditolak karena tidak memenuhi persyaratan video unboxing atau segel steril.",
          refunded:
            "Refund telah diproses ke metode pembayaran asal pelanggan.",
        }
      const noteToSave = note.trim() || defaultNotes[nextStatus]

      setSubmitting(true)
      try {
        const res = await rbacFetch(
          `/admin/returns/${encodeURIComponent(claimId)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: nextStatus,
              reviewNote: noteToSave,
            }),
          }
        )
        const data = (await res.json().catch(() => ({}))) as {
          message?: string
        }
        if (!res.ok) {
          setFeedback({
            type: "error",
            message:
              data.message ||
              `Gagal memperbarui status klaim (HTTP ${res.status}).`,
          })
          return false
        }

        const updated = extractSingleClaim(data)
        setClaims((prev) =>
          prev.map((item) => {
            if (item.id !== claimId) return item
            if (updated) return updated
            return {
              ...item,
              status: nextStatus,
              review_note: noteToSave,
              reviewed_at: new Date().toISOString(),
            }
          })
        )
        setFeedback({
          type: "success",
          message: `Status klaim ${updated?.display_id ?? claimId} diperbarui menjadi "${getReturnStatusBadge(nextStatus).label}".`,
        })
        return true
      } catch {
        setFeedback({
          type: "error",
          message: "Terjadi kesalahan jaringan saat memproses keputusan retur.",
        })
        return false
      } finally {
        setSubmitting(false)
      }
    },
    []
  )

  return {
    claims,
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
