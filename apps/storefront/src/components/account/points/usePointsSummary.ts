"use client"

import { useCallback, useEffect, useState } from "react"
import type { PointsLedgerEntry, PointsSummary } from "@interdispo/shared-types"

/** Loads the Poin Dispo balance of the signed-in customer. */
export function usePointsSummary() {
  const [summary, setSummary] = useState<PointsSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let ignore = false
    fetch("/api/store/interdispo/account/points", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = (await res.json()) as { summary?: PointsSummary }
        if (!ignore) setSummary(data.summary ?? null)
      })
      .catch(() => {
        if (!ignore) setHasError(true)
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [])

  return { summary, isLoading, hasError }
}

const PAGE_SIZE = 20

/** Pages through the points ledger, newest first. */
export function usePointsHistory() {
  const [entries, setEntries] = useState<PointsLedgerEntry[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)

  const loadPage = useCallback(async (offset: number) => {
    setIsLoading(true)
    setHasError(false)
    try {
      const res = await fetch(
        `/api/store/interdispo/account/points/history?limit=${PAGE_SIZE}&offset=${offset}`,
        { cache: "no-store" }
      )
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as { entries?: PointsLedgerEntry[]; hasMore?: boolean }
      const page = data.entries ?? []
      setEntries((prev) => (offset === 0 ? page : [...prev, ...page]))
      setHasMore(Boolean(data.hasMore))
    } catch {
      setHasError(true)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadPage(0)
  }, [loadPage])

  const loadMore = useCallback(() => loadPage(entries.length), [entries.length, loadPage])

  return { entries, hasMore, isLoading, hasError, loadMore }
}
