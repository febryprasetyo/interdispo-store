"use client"

import React, { Suspense, useCallback, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Truck } from "lucide-react"
import { useCart } from "@/context/CartContext"
import { OrderLookupForm } from "@/components/tracking/OrderLookupForm"
import { OrderStatusCard } from "@/components/tracking/OrderStatusCard"
import { TrackingTimelineCard } from "@/components/tracking/TrackingTimelineCard"
import { TrackedItemsSummary } from "@/components/tracking/TrackedItemsSummary"
import { TrackingPageSkeleton, TrackingResultSkeleton } from "@/components/tracking/TrackingSkeletons"
import type { LiveTrackedOrder } from "@/components/tracking/types"
import { useStoreName } from "@/context/StoreSettingsContext"

function LacakPesananContent() {
  const storeName = useStoreName()
  const searchParams = useSearchParams()
  const { pendingOrder } = useCart()

  const initialOrder = searchParams.get("order") ?? searchParams.get("displayId") ?? ""
  const initialToken = searchParams.get("token") ?? ""

  const [orderInput, setOrderInput] = useState(initialOrder)
  const [contactInput, setContactInput] = useState("")
  const [activeToken, setActiveToken] = useState<string | undefined>(
    initialToken || undefined
  )
  const [trackedOrder, setTrackedOrder] = useState<LiveTrackedOrder | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [copiedWaybill, setCopiedWaybill] = useState(false)

  const performLookup = useCallback(
    async (rawId: string, rawContact: string, overrideToken?: string) => {
      const normalizedId = rawId.trim().toUpperCase()
      const trimmedContact = rawContact.trim()
      const tokenToUse =
        overrideToken ??
        (pendingOrder && pendingOrder.displayId.toUpperCase() === normalizedId
          ? pendingOrder.guestToken
          : undefined)

      setErrorMessage(null)

      if (!normalizedId) {
        setTrackedOrder(null)
        setErrorMessage("Mohon masukkan Nomor Pesanan Anda.")
        return
      }

      if (!trimmedContact && !tokenToUse) {
        setTrackedOrder(null)
        setErrorMessage(
          "Mohon masukkan No. WhatsApp atau Email yang digunakan saat checkout."
        )
        return
      }

      setIsLoading(true)
      try {
        const res = await fetch("/api/store/interdispo/track-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayId: normalizedId,
            ...(trimmedContact ? { contact: trimmedContact } : {}),
            ...(tokenToUse ? { guestToken: tokenToUse } : {}),
          }),
        })

        const data = (await res.json().catch(() => ({}))) as LiveTrackedOrder & {
          error?: string
          message?: string
          code?: string
        }

        if (!res.ok) {
          setTrackedOrder(null)
          if (res.status === 404) {
            setErrorMessage(
              data.error ?? `Pesanan dengan nomor "${normalizedId}" tidak ditemukan.`
            )
            return
          }
          if (res.status === 403) {
            setErrorMessage(
              data.error ??
                "Verifikasi gagal: Nomor WhatsApp atau Email tidak cocok dengan pesanan ini."
            )
            return
          }
          setErrorMessage(
            data.error ?? data.message ?? `Gagal melacak pesanan (${res.status}).`
          )
          return
        }

        setActiveToken(tokenToUse)
        setTrackedOrder(data)
      } catch {
        setTrackedOrder(null)
        setErrorMessage(
          "Gagal menghubungi layanan pelacakan pesanan. Silakan coba beberapa saat lagi."
        )
      } finally {
        setIsLoading(false)
      }
    },
    [pendingOrder]
  )

  useEffect(() => {
    if (initialOrder && initialToken) {
      void performLookup(initialOrder, "", initialToken)
    }
  }, [initialOrder, initialToken, performLookup])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void performLookup(orderInput, contactInput)
  }

  const handleQuickLookup = (
    displayId: string,
    contact: string,
    guestToken?: string
  ) => {
    setOrderInput(displayId)
    setContactInput(contact)
    void performLookup(displayId, contact, guestToken)
  }

  const handleCopyWaybill = async (waybill: string) => {
    try {
      await navigator.clipboard.writeText(waybill)
      setCopiedWaybill(true)
      setTimeout(() => setCopiedWaybill(false), 2000)
    } catch {
      setCopiedWaybill(false)
    }
  }

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      <section className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#014EA2] mb-3">
            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
            Tanpa Perlu Masuk Akun
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#01244D] tracking-tight">
            Lacak Pesanan {storeName}
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-xl mx-auto">
            Pantau status pembayaran, pengemasan, hingga nomor resi pengiriman secara real-time.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <OrderLookupForm
          orderInput={orderInput}
          contactInput={contactInput}
          isLoading={isLoading}
          errorMessage={errorMessage}
          pendingOrder={pendingOrder}
          onOrderInputChange={setOrderInput}
          onContactInputChange={setContactInput}
          onQuickLookup={handleQuickLookup}
          onSubmit={handleSubmit}
        />

        {isLoading && !trackedOrder && <TrackingResultSkeleton />}

        {trackedOrder && (
          <div className="space-y-6">
            <OrderStatusCard
              order={trackedOrder}
              guestToken={activeToken}
              copiedWaybill={copiedWaybill}
              onCopyWaybill={handleCopyWaybill}
            />
            <TrackingTimelineCard
              trackingHistory={trackedOrder.tracking_history}
              createdAt={trackedOrder.createdAt}
              paymentStatus={trackedOrder.paymentStatus}
              courierName={trackedOrder.courierName}
              serviceName={trackedOrder.serviceName}
            />
            <TrackedItemsSummary
              displayId={trackedOrder.displayId}
              items={trackedOrder.items}
              subtotal={trackedOrder.subtotal}
              discountAmount={trackedOrder.discountAmount}
              pointsDiscountAmount={trackedOrder.pointsDiscountAmount ?? 0}
              shippingFee={trackedOrder.shippingFee}
              insuranceFee={trackedOrder.insuranceFee}
              grossAmount={trackedOrder.grossAmount}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default function LacakPesananPage() {
  return (
    <Suspense fallback={<TrackingPageSkeleton />}>
      <LacakPesananContent />
    </Suspense>
  )
}
