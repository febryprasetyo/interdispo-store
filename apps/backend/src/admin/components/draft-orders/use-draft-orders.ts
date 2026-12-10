import { useCallback, useEffect, useMemo, useState } from "react"
import {
  convertDraftOrderApi,
  deleteDraftOrderApi,
  listDraftOrdersApi,
} from "./draft-order-api"
import {
  type DraftOrderKpiMetrics,
  type DraftOrderListSegment,
  type DraftOrderRecord,
  isDraftOrderCompleted,
  resolveDraftCustomerName,
} from "./types"

const PAGE_LIMIT = 25
const FETCH_LIMIT = 200
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

export interface DraftOrderFeedback {
  type: "success" | "error"
  message: string
}

export interface UseDraftOrdersReturn {
  draftOrders: DraftOrderRecord[]
  paginatedDraftOrders: DraftOrderRecord[]
  filteredTotal: number
  limit: number
  offset: number
  segment: DraftOrderListSegment
  searchQuery: string
  loading: boolean
  mutating: boolean
  error: string | null
  feedback: DraftOrderFeedback | null
  kpiMetrics: DraftOrderKpiMetrics
  setSearchQuery: (q: string) => void
  setSegment: (next: DraftOrderListSegment) => void
  setOffset: (nextOffset: number) => void
  clearError: () => void
  clearFeedback: () => void
  refresh: () => Promise<void>
  convertDraft: (draft: DraftOrderRecord) => Promise<string | null>
  deleteDraft: (draft: DraftOrderRecord) => Promise<boolean>
}

function matchesSearch(draft: DraftOrderRecord, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true
  const customerName = resolveDraftCustomerName(draft).toLowerCase()
  const email = (draft.email ?? "").toLowerCase()
  const displayId = draft.displayId.toLowerCase()
  const rawDisplay = draft.display_id !== null ? String(draft.display_id).toLowerCase() : ""
  const id = draft.id.toLowerCase()
  return (
    displayId.includes(normalizedQuery) ||
    rawDisplay.includes(normalizedQuery) ||
    id.includes(normalizedQuery) ||
    customerName.includes(normalizedQuery) ||
    email.includes(normalizedQuery)
  )
}

/**
 * State hook for the Draft Orders list page: fetches draft orders, computes KPI metrics,
 * manages search/segmented filters and client pagination, and handles convert/delete actions.
 */
export function useDraftOrders(): UseDraftOrdersReturn {
  const [allDrafts, setAllDrafts] = useState<DraftOrderRecord[]>([])
  const [segment, setSegmentState] = useState<DraftOrderListSegment>("all")
  const [searchQuery, setSearchQueryState] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [mutating, setMutating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<DraftOrderFeedback | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
      setOffset(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const fetchDraftOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await listDraftOrdersApi({
        limit: FETCH_LIMIT,
        offset: 0,
      })
      setAllDrafts(result.draftOrders)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar draf pesanan.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchDraftOrders()
  }, [fetchDraftOrders])

  const kpiMetrics = useMemo<DraftOrderKpiMetrics>(() => {
    const now = Date.now()
    let open = 0
    let completed = 0
    let estimatedValue = 0
    let last7Days = 0

    for (const draft of allDrafts) {
      if (isDraftOrderCompleted(draft.status)) {
        completed += 1
      } else {
        open += 1
        estimatedValue += draft.total
      }

      if (draft.created_at) {
        const ts = Date.parse(draft.created_at)
        if (!Number.isNaN(ts) && now - ts <= SEVEN_DAYS_MS) {
          last7Days += 1
        }
      }
    }

    return {
      total: allDrafts.length,
      open,
      completed,
      estimatedValue,
      last7Days,
    }
  }, [allDrafts])

  const filteredDrafts = useMemo(() => {
    const q = debouncedQuery.toLowerCase()
    return allDrafts.filter((draft) => {
      const completed = isDraftOrderCompleted(draft.status)
      if (segment === "open" && completed) return false
      if (segment === "completed" && !completed) return false
      return matchesSearch(draft, q)
    })
  }, [allDrafts, segment, debouncedQuery])

  const paginatedDraftOrders = useMemo(
    () => filteredDrafts.slice(offset, offset + PAGE_LIMIT),
    [filteredDrafts, offset]
  )

  const setSegment = useCallback((next: DraftOrderListSegment) => {
    setSegmentState(next)
    setOffset(0)
  }, [])

  const setSearchQuery = useCallback((q: string) => {
    setSearchQueryState(q)
  }, [])

  const convertDraft = useCallback(
    async (draft: DraftOrderRecord): Promise<string | null> => {
      setMutating(true)
      setError(null)
      try {
        const { orderId } = await convertDraftOrderApi(draft.id)
        setFeedback({
          type: "success",
          message: `Draf ${draft.displayId} berhasil dikonversi menjadi pesanan aktif.`,
        })
        await fetchDraftOrders()
        return orderId
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengonversi draf menjadi pesanan aktif."
        )
        return null
      } finally {
        setMutating(false)
      }
    },
    [fetchDraftOrders]
  )

  const deleteDraft = useCallback(
    async (draft: DraftOrderRecord): Promise<boolean> => {
      setMutating(true)
      setError(null)
      try {
        await deleteDraftOrderApi(draft.id)
        setFeedback({
          type: "success",
          message: `Draf ${draft.displayId} berhasil dihapus.`,
        })
        await fetchDraftOrders()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus draf pesanan.")
        return false
      } finally {
        setMutating(false)
      }
    },
    [fetchDraftOrders]
  )

  return {
    draftOrders: filteredDrafts,
    paginatedDraftOrders,
    filteredTotal: filteredDrafts.length,
    limit: PAGE_LIMIT,
    offset,
    segment,
    searchQuery,
    loading,
    mutating,
    error,
    feedback,
    kpiMetrics,
    setSearchQuery,
    setSegment,
    setOffset,
    clearError: () => setError(null),
    clearFeedback: () => setFeedback(null),
    refresh: fetchDraftOrders,
    convertDraft,
    deleteDraft,
  }
}
