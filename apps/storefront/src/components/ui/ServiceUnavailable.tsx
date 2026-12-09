"use client"

import { useEffect, useState } from "react"
import { RefreshCw, WifiOff } from "lucide-react"
import { Skeleton, SkeletonCircle } from "./Skeleton"

/** Jeda (detik) sebelum mencoba memuat ulang data dari backend/CMS secara otomatis. */
export const SERVICE_RETRY_SECONDS = 15

export interface ServiceUnavailableProps {
  /** Dipanggil saat mencoba ulang (otomatis setiap hitungan mundur habis, atau lewat tombol). */
  onRetry: () => void
  /** Tampilkan kerangka header & footer (dipakai saat seluruh shell gagal dimuat). */
  fullPage?: boolean
}

function SkeletonBlock({ className }: { className: string }) {
  return <Skeleton className={`rounded-xl ${className}`} />
}

/** Kerangka halaman (skeleton) yang beranimasi selama menunggu layanan pulih. */
function PageSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6">
      <SkeletonBlock className="aspect-[2/1] sm:aspect-auto sm:h-56 w-full" />
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="bg-white border border-[#E2E8F0] rounded-xl p-3 flex flex-col items-center gap-2">
            <SkeletonCircle className="w-9 h-9" />
            <Skeleton className="h-2.5 w-4/5" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <Skeleton className="aspect-square w-full rounded-none" tone="soft" />
            <div className="p-3 space-y-2">
              <Skeleton className="h-3 w-4/5" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-4 w-2/5 mt-1" />
              <Skeleton className="h-8 w-full rounded-lg mt-2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Halaman gangguan saat backend/CMS tidak dapat dihubungi. Tidak menampilkan data lama/cadangan;
 * hanya pesan, animasi skeleton, dan percobaan muat ulang otomatis.
 */
export function ServiceUnavailable({ onRetry, fullPage = false }: ServiceUnavailableProps) {
  const [secondsLeft, setSecondsLeft] = useState(SERVICE_RETRY_SECONDS)

  useEffect(() => {
    if (secondsLeft <= 0) {
      onRetry()
      setSecondsLeft(SERVICE_RETRY_SECONDS)
      return
    }
    const timer = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [secondsLeft, onRetry])

  const notice = (
    <div
      role="alert"
      className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-center space-y-3"
    >
      <div className="flex items-center justify-center gap-2 text-amber-800 font-bold">
        <WifiOff className="w-5 h-5" aria-hidden="true" />
        Layanan sedang mengalami gangguan
      </div>
      <p className="text-sm text-amber-900/80 leading-relaxed">
        Kami sedang memulihkan koneksi ke server toko. Halaman akan dimuat ulang otomatis dalam{" "}
        <strong aria-live="polite">{secondsLeft} detik</strong>.
      </p>
      <button
        type="button"
        onClick={() => {
          onRetry()
          setSecondsLeft(SERVICE_RETRY_SECONDS)
        }}
        className="inline-flex items-center gap-2 rounded-xl bg-[#014EA2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#01244D] transition-colors"
      >
        <RefreshCw className="w-4 h-4" aria-hidden="true" />
        Coba Lagi Sekarang
      </button>
    </div>
  )

  const body = (
    <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {notice}
      <PageSkeleton />
    </div>
  )

  if (!fullPage) return body

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <div aria-hidden="true" className="bg-white border-b border-slate-200">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-4">
          <SkeletonBlock className="h-9 w-32" />
          <SkeletonBlock className="h-10 flex-1" />
          <SkeletonBlock className="h-9 w-24" />
        </div>
      </div>
      <main className="flex-1">{body}</main>
      <div aria-hidden="true" className="bg-[#01244D] h-40" />
    </div>
  )
}
