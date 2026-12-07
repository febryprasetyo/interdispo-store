"use client"

import { useEffect, useState } from "react"
import type { PaymentChannelConfig } from "@interdispo/shared-types"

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

/** Skeleton baris metode pembayaran selama data CMS dimuat. */
export function PaymentChannelsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="space-y-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-12 w-full animate-pulse rounded-xl bg-slate-200/80" />
      ))}
    </div>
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
