"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import type { GuestOrderPayload } from "@interdispo/shared-types"
import { AlertCircle, ArrowRight, Clock, X } from "lucide-react"
import { useCart } from "@/context/CartContext"
import { formatRupiah } from "@/lib/data/format"

function formatRemaining(expiresAt: string): string {
  const diffMs = new Date(expiresAt).getTime() - Date.now()
  if (diffMs <= 0) return "00:00:00"
  const totalSec = Math.floor(diffMs / 1000)
  const hrs = Math.floor(totalSec / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = totalSec % 60
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":")
}

export function GuestRecoveryBanner() {
  const { pendingOrder, clearPendingOrder } = useCart()
  const [liveOrder, setLiveOrder] = useState<GuestOrderPayload | null>(null)
  const [remaining, setRemaining] = useState<string>("")

  useEffect(() => {
    if (!pendingOrder) {
      setLiveOrder(null)
      return
    }
    let cancelled = false
    const qs = pendingOrder.guestToken
      ? `?token=${encodeURIComponent(pendingOrder.guestToken)}`
      : ""
    fetch(
      `/api/store/interdispo/guest-orders/${encodeURIComponent(pendingOrder.displayId)}${qs}`,
      { cache: "no-store" }
    )
      .then(async (res) => {
        if (cancelled) return
        if (!res.ok) {
          if (res.status === 404 || res.status === 403) {
            clearPendingOrder()
          }
          setLiveOrder(null)
          return
        }
        const data = (await res.json()) as GuestOrderPayload
        if (cancelled) return
        if (data.status === "awaiting_method" || data.status === "pending") {
          setLiveOrder(data)
        } else {
          clearPendingOrder()
          setLiveOrder(null)
        }
      })
      .catch(() => {
        // Keep silent on transient network error
      })

    return () => {
      cancelled = true
    }
  }, [pendingOrder, clearPendingOrder])

  const effectiveExpiresAt = liveOrder?.active_attempt?.expires_at ?? liveOrder?.expires_at
  const isVisible =
    pendingOrder !== null &&
    liveOrder !== null &&
    (liveOrder.status === "awaiting_method" || liveOrder.status === "pending")

  useEffect(() => {
    if (!isVisible || !effectiveExpiresAt) return
    setRemaining(formatRemaining(effectiveExpiresAt))
    const timer = setInterval(() => {
      setRemaining(formatRemaining(effectiveExpiresAt))
    }, 1000)
    return () => clearInterval(timer)
  }, [isVisible, effectiveExpiresAt])

  if (!isVisible || !pendingOrder || !liveOrder) {
    return null
  }

  const paymentHref = pendingOrder.guestToken
    ? `/checkout/payment/${encodeURIComponent(pendingOrder.displayId)}?token=${encodeURIComponent(pendingOrder.guestToken)}`
    : `/checkout/payment/${encodeURIComponent(pendingOrder.displayId)}`

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#FFFBEB] border-b border-[#F59E0B]/40 text-slate-900"
    >
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <div className="text-xs sm:text-sm leading-snug">
            <span className="font-semibold text-slate-900">Pesanan </span>
            <span className="font-mono font-bold text-brand-navy">#{liveOrder.display_id}</span>
            <span className="text-slate-700"> menunggu pembayaran </span>
            <span className="font-mono font-bold tabular-nums text-brand-primary">
              ({formatRupiah(liveOrder.gross_amount)})
            </span>
            {remaining && (
              <span className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] font-mono text-xs font-bold tabular-nums">
                <Clock className="w-3 h-3" aria-hidden="true" />
                Sisa {remaining}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={paymentHref}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-brand-primary hover:bg-brand-navy text-white text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <span>Lanjutkan Pembayaran</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => clearPendingOrder()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-surface hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tutup</span>
          </button>
        </div>
      </div>
    </div>
  )
}
