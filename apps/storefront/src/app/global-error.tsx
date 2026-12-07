"use client"

import { useCallback, useEffect } from "react"
import { ServiceUnavailable } from "@/components/ui/ServiceUnavailable"
import "./globals.css"

/**
 * Batas error tingkat root: dipakai saat data shell dari CMS (branding, navigasi, kontak)
 * gagal dimuat sehingga layout utama tidak bisa dirender.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error("[storefront] Shell CMS gagal dimuat:", error.digest ?? error.message)
  }, [error])

  const retry = useCallback(() => window.location.reload(), [])

  return (
    <html lang="id">
      <body className="min-h-screen font-sans antialiased bg-canvas text-slate-900">
        <ServiceUnavailable onRetry={retry} fullPage />
      </body>
    </html>
  )
}
