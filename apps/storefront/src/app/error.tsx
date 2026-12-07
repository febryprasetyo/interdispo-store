"use client"

import { startTransition, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ServiceUnavailable } from "@/components/ui/ServiceUnavailable"

/** Batas error per halaman: header/footer tetap tampil, konten diganti halaman gangguan. */
export default function StorefrontError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const router = useRouter()

  useEffect(() => {
    console.error("[storefront] Gagal memuat halaman:", error.digest ?? error.message)
  }, [error])

  const retry = useCallback(() => {
    startTransition(() => {
      router.refresh()
      reset()
    })
  }, [router, reset])

  return <ServiceUnavailable onRetry={retry} />
}
