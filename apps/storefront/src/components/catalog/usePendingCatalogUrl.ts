"use client"

import { useCallback, useEffect, useRef, useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

export function withQuery(path: string, params: URLSearchParams): string {
  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}

interface PendingNavigation {
  /** Target URL of the latest catalog navigation not yet committed. */
  url: string
  /** Committed URL when that navigation started. */
  base: string
}

function splitUrl(url: string) {
  const parsed = new URL(url, "http://catalog.local")
  return { pathname: parsed.pathname, params: parsed.searchParams }
}

/**
 * Catalog navigation with an optimistic target URL. While a server navigation is
 * pending, the latest target is what controls show and what further filter updates
 * compose on, so rapid changes never drop earlier selections. The committed URL wins
 * again once it reaches the target, or once it changes some other way (back/forward).
 */
export function usePendingCatalogUrl() {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const committedUrl = withQuery(pathname, new URLSearchParams(searchParams.toString()))

  const pendingRef = useRef<PendingNavigation | null>(null)
  const [pendingUrl, setPendingUrl] = useState<string | null>(null)

  useEffect(() => {
    const pending = pendingRef.current
    if (!pending) return
    const reachedTarget = pending.url === committedUrl
    const movedElsewhere = !isPending && committedUrl !== pending.base
    if (reachedTarget || movedElsewhere) {
      pendingRef.current = null
      setPendingUrl(null)
    }
  }, [committedUrl, isPending])

  const navigate = useCallback(
    (href: string) => {
      pendingRef.current = { url: href, base: committedUrl }
      setPendingUrl(href)
      startTransition(() => router.push(href, { scroll: false }))
    },
    [committedUrl, router]
  )

  /** Latest target (pending, else committed), read synchronously for composing updates. */
  const latestTarget = useCallback(
    () => splitUrl(pendingRef.current?.url ?? committedUrl),
    [committedUrl]
  )

  return {
    isPending,
    navigate,
    latestTarget,
    /** What the controls should reflect right now. */
    effective: splitUrl(pendingUrl ?? committedUrl),
    hasPendingTarget: pendingUrl !== null,
  }
}
