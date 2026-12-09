"use client"

import { useEffect, useState } from "react"
import type { PaymentChannelConfig } from "@interdispo/shared-types"
import { Skeleton, SkeletonCircle, SkeletonRegion } from "@/components/ui"

export interface PaymentChannelsState {
  /** `null` selama masih memuat dari CMS. */
  channels: PaymentChannelConfig[] | null
  error: boolean
}

/**
 * Daftar metode pembayaran aktif dari CMS (store-settings). Tidak ada daftar cadangan:
 * selama memuat tampilkan skeleton, bila gagal tampilkan pesan.
 * Jika `provided` diberikan (sudah dimuat induk), hook tidak melakukan fetch.
 */
export function usePaymentChannels(provided?: PaymentChannelConfig[]): PaymentChannelsState {
  const [state, setState] = useState<PaymentChannelsState>({ channels: provided ?? null, error: false })

  useEffect(() => {
    if (provided !== undefined) {
      setState({ channels: provided, error: false })
      return
    }
    let cancelled = false
    fetch("/api/store/interdispo/store-settings", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = (await res.json()) as { paymentMethods?: PaymentChannelConfig[] }
        if (!Array.isArray(data.paymentMethods)) throw new Error("paymentMethods tidak tersedia")
        return data.paymentMethods
      })
      .then((list) => {
        if (!cancelled) setState({ channels: list, error: false })
      })
      .catch(() => {
        if (!cancelled) setState({ channels: [], error: true })
      })
    return () => {
      cancelled = true
    }
  }, [provided])

  return state
}

/**
 * Skeleton metode pembayaran selama data CMS dimuat.
 * `compact` meniru baris ringkas di checkout (logo kecil + label + radio);
 * `grouped` meniru daftar berkelompok di halaman pembayaran (header grup + baris radio/logo/label/deskripsi).
 */
export function PaymentChannelsSkeleton({
  rows = 4,
  variant = "compact",
}: {
  rows?: number
  variant?: "compact" | "grouped"
}) {
  if (variant === "grouped") {
    const groups = [Math.min(2, rows), Math.max(1, rows - 2)]
    return (
      <SkeletonRegion label="Memuat metode pembayaran" className="block space-y-3">
        {groups.map((count, g) => (
          <div key={g} className="rounded-xl border border-slate-200 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-4 w-6 rounded-full" tone="soft" />
              </div>
              <Skeleton className="h-3 w-16" tone="soft" />
            </div>
            <div className="mt-3 space-y-2">
              {Array.from({ length: count }, (_, i) => (
                <div key={i} className="flex min-h-[56px] items-center gap-3 rounded-xl border border-slate-200 p-3.5">
                  <SkeletonCircle className="h-5 w-5" />
                  <Skeleton className="h-9 w-20 rounded-lg" />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <Skeleton className={`h-3.5 ${i % 2 ? "w-28" : "w-36"}`} />
                    <Skeleton className="h-3 w-3/5" tone="soft" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </SkeletonRegion>
    )
  }

  return (
    <SkeletonRegion label="Memuat metode pembayaran" className="block space-y-1.5">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5"
        >
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-16 rounded-md" />
            <Skeleton className={`h-3 ${["w-24", "w-32", "w-20", "w-28"][i % 4]}`} />
          </div>
          <SkeletonCircle className="h-4 w-4" />
        </div>
      ))}
    </SkeletonRegion>
  )
}

/** Pesan saat metode pembayaran gagal dimuat atau belum ada yang aktif di CMS. */
export function PaymentChannelsUnavailable({ error }: { error: boolean }) {
  return (
    <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
      {error
        ? "Metode pembayaran gagal dimuat. Muat ulang halaman beberapa saat lagi."
        : "Belum ada metode pembayaran yang aktif. Silakan hubungi Customer Service."}
    </p>
  )
}
