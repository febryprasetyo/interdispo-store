"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import type {
  GuestOrderPayload,
  PaymentAttemptRecord,
  ProviderMode,
} from "@interdispo/shared-types"
import { CheckCircle2, Clock } from "lucide-react"
import { useCart } from "@/context/CartContext"
import { formatRupiah } from "@/lib/data/format"
import type { PaymentChannel } from "@/lib/api/types"
import {
  PaymentMethodList,
  type PaymentExpiryDurations,
} from "@/components/checkout/PaymentMethodList"
import { PaymentInstructionPanel } from "@/components/checkout/PaymentInstructionPanel"
import type { PaymentSimAction } from "@/components/checkout/payment/DemoPaymentSimBar"
import { PaymentOrderSidebar } from "./PaymentOrderSidebar"
import { takeOrderCartBackup } from "@/lib/cart/order-cart-backup"
import {
  OrderLoadingView,
  OrderNotFoundView,
  OrderSettledView,
  OrderTerminatedView,
} from "./PaymentStatusViews"

interface GuestOrderApiPayload extends GuestOrderPayload {
  paymentSettings?: PaymentExpiryDurations & { autoCancelOnExpiry?: boolean }
}

function getRemainingSeconds(expiresAt: string): number {
  const diffMs = new Date(expiresAt).getTime() - Date.now()
  return Math.max(0, Math.floor(diffMs / 1000))
}

function formatCountdown(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(" : ")
}

export default function DedicatedPaymentPage() {
  const params = useParams<{ display_id: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const {
    pendingOrder,
    clearPendingOrder,
    openDrawer,
    restoreItems,
  } = useCart()

  const displayIdParam = decodeURIComponent(params?.display_id ?? "")
  const isMatchingLocalOrder =
    pendingOrder !== null && pendingOrder.displayId === displayIdParam
  const guestToken =
    searchParams.get("token") ??
    (isMatchingLocalOrder ? pendingOrder?.guestToken : undefined) ??
    undefined

  const [guestOrder, setGuestOrder] = useState<GuestOrderApiPayload | null>(null)
  const [isLoadingOrder, setIsLoadingOrder] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isChoosingMethod, setIsChoosingMethod] = useState(false)
  const [draftChannel, setDraftChannel] = useState<PaymentChannel | null>(null)
  const [isCharging, setIsCharging] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [isCheckingStatus, setIsCheckingStatus] = useState(false)
  const [simulatingAction, setSimulatingAction] = useState<PaymentSimAction | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0)

  const fetchGuestOrder = useCallback(async () => {
    if (!displayIdParam) return null
    const encodedId = encodeURIComponent(displayIdParam)
    const qs = guestToken ? `?token=${encodeURIComponent(guestToken)}` : ""
    const res = await fetch(`/api/store/interdispo/guest-orders/${encodedId}${qs}`, {
      cache: "no-store",
    })
    const data = (await res.json().catch(() => ({}))) as GuestOrderApiPayload & {
      error?: string
    }
    if (!res.ok) {
      throw new Error(data.error ?? `Gagal memuat pesanan (${res.status}).`)
    }
    return data
  }, [displayIdParam, guestToken])

  const refreshOrder = useCallback(async () => {
    const data = await fetchGuestOrder()
    if (!data) return null
    setGuestOrder(data)
    setLoadError(null)
    if (
      isMatchingLocalOrder &&
      (data.status === "settlement" || data.status === "cancel" || data.status === "expire")
    ) {
      clearPendingOrder()
    }
    return data
  }, [fetchGuestOrder, isMatchingLocalOrder, clearPendingOrder])

  useEffect(() => {
    let cancelled = false
    setIsLoadingOrder(true)
    fetchGuestOrder()
      .then((data) => {
        if (cancelled || !data) return
        setGuestOrder(data)
        setLoadError(null)
        const firstEnabled = data.enabled_channels
          ?.filter((c) => c.enabled !== false)
          .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))[0]
        setDraftChannel((prev) => prev ?? (firstEnabled?.id as PaymentChannel) ?? null)
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setLoadError(err.message)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingOrder(false)
      })
    return () => {
      cancelled = true
    }
  }, [fetchGuestOrder])

  const effectiveExpiresAt =
    guestOrder?.active_attempt?.expires_at ??
    guestOrder?.expires_at

  useEffect(() => {
    if (!effectiveExpiresAt) return
    setRemainingSeconds(getRemainingSeconds(effectiveExpiresAt))
    const interval = window.setInterval(() => {
      setRemainingSeconds(getRemainingSeconds(effectiveExpiresAt))
    }, 1000)
    return () => window.clearInterval(interval)
  }, [effectiveExpiresAt])

  const activeStatus = guestOrder?.status

  useEffect(() => {
    if (!guestOrder || activeStatus !== "pending") return
    const timer = window.setInterval(() => {
      void refreshOrder().catch(() => {
        // Ignore transient polling errors
      })
    }, 5000)
    return () => window.clearInterval(timer)
  }, [guestOrder, activeStatus, refreshOrder])

  const handleConfirmMethod = async () => {
    if (!draftChannel || isCharging) return
    setIsCharging(true)
    setStatusMessage(null)
    setActionError(null)

    try {
      const encodedId = encodeURIComponent(displayIdParam)
      const res = await fetch(`/api/store/interdispo/guest-orders/${encodedId}/charge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: draftChannel,
          ...(guestToken ? { token: guestToken } : {}),
        }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        attempt?: PaymentAttemptRecord
        paymentMode?: ProviderMode
        error?: string
      }
      if (!res.ok) {
        throw new Error(data.error ?? `Gagal membuat instruksi pembayaran (${res.status}).`)
      }
      setIsChoosingMethod(false)
      await refreshOrder()
    } catch (err) {
      setActionError((err as Error).message)
    } finally {
      setIsCharging(false)
    }
  }

  const handleChangeMethod = () => {
    const currentChannel = guestOrder?.active_attempt?.channel ?? null
    if (currentChannel) setDraftChannel(currentChannel)
    setStatusMessage(null)
    setActionError(null)
    setIsChoosingMethod(true)
  }

  const handleCheckStatus = async () => {
    if (isCheckingStatus) return
    setIsCheckingStatus(true)
    setStatusMessage(null)
    setActionError(null)
    try {
      const updated = await refreshOrder()
      if (updated) {
        setStatusMessage(
          updated.status === "settlement"
            ? "Pembayaran telah terkonfirmasi lunas."
            : `Status saat ini: ${updated.status}. Menunggu pembayaran masuk.`
        )
      }
    } catch (err) {
      setActionError((err as Error).message)
    } finally {
      setIsCheckingStatus(false)
    }
  }

  const handleSimulateAction = async (action: PaymentSimAction) => {
    if (simulatingAction) return
    setSimulatingAction(action)
    setStatusMessage(null)
    setActionError(null)
    try {
      const encodedId = encodeURIComponent(displayIdParam)
      const res = await fetch(
        `/api/store/interdispo/guest-orders/${encodedId}/simulate-payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            ...(guestToken ? { token: guestToken } : {}),
          }),
        }
      )
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        throw new Error(data.error ?? `Simulasi gagal (${res.status}).`)
      }
      await refreshOrder()
    } catch (err) {
      setActionError((err as Error).message)
    } finally {
      setSimulatingAction(null)
    }
  }

  // Cancels the order server-side first (Midtrans transaction + stock reservation), then
  // returns the buyer to the cart. Items stay in the local cart for re-checkout.
  const handleCancelAndRestore = async () => {
    if (isCancelling) return
    setIsCancelling(true)
    setActionError(null)
    try {
      const encodedId = encodeURIComponent(displayIdParam)
      const res = await fetch(`/api/store/interdispo/guest-orders/${encodedId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(guestToken ? { token: guestToken } : {}),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string }
      if (!res.ok) {
        if (data.code === "ORDER_ALREADY_PAID") await refreshOrder()
        throw new Error(data.error ?? `Gagal membatalkan pesanan (${res.status}).`)
      }
      const restored = takeOrderCartBackup(displayIdParam)
      if (restored) restoreItems(restored)
      clearPendingOrder()
      router.push("/katalog")
      window.setTimeout(() => {
        openDrawer()
      }, 150)
    } catch (err) {
      setActionError((err as Error).message)
    } finally {
      setIsCancelling(false)
    }
  }

  const resolvedView = useMemo(() => {
    if (guestOrder) {
      return {
        displayId: guestOrder.display_id,
        status: guestOrder.status,
        paymentMode: guestOrder.payment_mode,
        subtotal: guestOrder.subtotal,
        discountAmount: guestOrder.discount_amount,
        pointsDiscountAmount: guestOrder.points_discount_amount ?? 0,
        shippingFee: guestOrder.shipping_fee,
        insuranceFee: guestOrder.insurance_fee,
        grossAmount: guestOrder.gross_amount,
        customerName: guestOrder.customer_name,
        customerEmail: guestOrder.customer_email,
        customerPhone: guestOrder.customer_phone,
        shippingSummary: guestOrder.shipping_summary,
        courierName: guestOrder.courier_name ?? "Kurir",
        serviceName: guestOrder.service_name ?? "",
        items: guestOrder.items.map((item) => ({
          sku: item.sku,
          title: item.title,
          variantLabel: item.variant_title ?? undefined,
          quantity: item.quantity,
          totalPrice: item.subtotal,
        })),
        activeAttempt: guestOrder.active_attempt,
        activeInstruction: guestOrder.active_instruction,
        enabledChannels: guestOrder.enabled_channels,
        expiryMinutes: guestOrder.paymentSettings,
      }
    }
    return null
  }, [guestOrder])

  if (isLoadingOrder && !resolvedView) {
    return <OrderLoadingView displayId={displayIdParam} />
  }

  if (!resolvedView) {
    return (
      <OrderNotFoundView
        displayId={displayIdParam}
        activeDisplayId={pendingOrder?.displayId}
        errorMessage={loadError}
      />
    )
  }

  if (resolvedView.status === "settlement") {
    return (
      <OrderSettledView
        displayId={resolvedView.displayId}
        customerEmail={resolvedView.customerEmail}
        customerPhone={resolvedView.customerPhone}
        selectedChannel={resolvedView.activeAttempt?.channel ?? null}
        grossAmount={resolvedView.grossAmount}
        channels={resolvedView.enabledChannels}
      />
    )
  }

  if (
    resolvedView.status === "expire" ||
    resolvedView.status === "cancel" ||
    resolvedView.status === "deny"
  ) {
    return (
      <OrderTerminatedView
        displayId={resolvedView.displayId}
        status={resolvedView.status}
        grossAmount={resolvedView.grossAmount}
      />
    )
  }

  const formattedCountdown = formatCountdown(remainingSeconds)
  const activeChannel = resolvedView.activeAttempt?.channel ?? null
  const showMethodPicker = isChoosingMethod || !activeChannel
  const nextAttemptNo = (resolvedView.activeAttempt?.attempt_no ?? 0) + 1
  const nextAttemptId = `${resolvedView.displayId}-A${nextAttemptNo}`

  return (
    <div className="mx-auto max-w-[1536px] px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-12">
      <div className="mb-6 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-3 py-1 text-xs font-bold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {showMethodPicker
                  ? "Pesanan Dibuat — Stok Diamankan"
                  : "Menunggu Pembayaran"}
              </span>
              <span className="font-mono text-sm font-extrabold text-[#01244D]">
                #{resolvedView.displayId}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
              {showMethodPicker
                ? "Pilih Metode Pembayaran Anda"
                : "Selesaikan Pembayaran Sesuai Instruksi"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="rounded-xl border border-[#15803D]/20 bg-white px-4 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Total Bayar
              </p>
              <p className="font-mono text-lg sm:text-xl font-extrabold tabular-nums text-[#014EA2]">
                {formatRupiah(resolvedView.grossAmount)}
              </p>
            </div>

            <div className="rounded-xl border border-[#15803D]/20 bg-white px-4 py-2.5">
              <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <Clock className="h-3 w-3 text-[#B45309]" />
                Bayar Sebelum
              </p>
              <p
                aria-live="polite"
                className="font-mono text-lg sm:text-xl font-extrabold tabular-nums text-[#B45309]"
              >
                {formattedCountdown}
              </p>
            </div>
          </div>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-[#DD0E1A]"
        >
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          {showMethodPicker ? (
            <PaymentMethodList
              selected={draftChannel}
              onSelect={setDraftChannel}
              onConfirm={handleConfirmMethod}
              grossAmount={resolvedView.grossAmount}
              isSubmitting={isCharging}
              nextAttemptId={nextAttemptId}
              channels={resolvedView.enabledChannels}
              expiryMinutes={resolvedView.expiryMinutes}
            />
          ) : (
            <PaymentInstructionPanel
              channel={activeChannel}
              displayId={resolvedView.displayId}
              midtransOrderId={
                resolvedView.activeAttempt?.midtrans_order_id ??
                `${resolvedView.displayId}-1`
              }
              grossAmount={
                resolvedView.activeAttempt?.gross_amount ?? resolvedView.grossAmount
              }
              remainingFormatted={formattedCountdown}
              instruction={resolvedView.activeInstruction}
              channels={resolvedView.enabledChannels}
              paymentMode={resolvedView.paymentMode}
              onChangeMethod={handleChangeMethod}
              onSimulateAction={handleSimulateAction}
              isSimulating={simulatingAction !== null}
              simulatingAction={simulatingAction}
              onCheckStatus={handleCheckStatus}
              isCheckingStatus={isCheckingStatus}
              statusMessage={statusMessage}
            />
          )}
        </div>

        <PaymentOrderSidebar
          items={resolvedView.items}
          subtotal={resolvedView.subtotal}
          discountAmount={resolvedView.discountAmount}
          pointsDiscountAmount={resolvedView.pointsDiscountAmount}
          shippingFee={resolvedView.shippingFee}
          insuranceFee={resolvedView.insuranceFee}
          grossAmount={resolvedView.grossAmount}
          courierName={resolvedView.courierName}
          serviceName={resolvedView.serviceName}
          customerName={resolvedView.customerName}
          customerPhone={resolvedView.customerPhone}
          customerEmail={resolvedView.customerEmail}
          shippingSummary={resolvedView.shippingSummary}
          showCancelRestore={isMatchingLocalOrder}
          isCancelling={isCancelling}
          onCancelAndRestore={handleCancelAndRestore}
        />
      </div>
    </div>
  )
}
