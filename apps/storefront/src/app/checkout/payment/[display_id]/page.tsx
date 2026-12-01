"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react"
import { useCart } from "@/context/CartContext"
import { formatRupiah } from "@/lib/data/format"
import { storefrontApi } from "@/lib/api/client"
import type { PaymentChannel, PaymentChargeResponse } from "@/lib/api/types"
import {
  getPaymentChannelLabel,
  PaymentMethodList,
} from "@/components/checkout/PaymentMethodList"
import { PaymentInstructionPanel } from "@/components/checkout/PaymentInstructionPanel"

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

function getChannelExpiryMs(channel: PaymentChannel): number {
  if (channel === "qris" || channel === "gopay" || channel === "shopeepay") {
    return 15 * 60 * 1000 // 15 menit
  }
  return 2 * 60 * 60 * 1000 // 2 jam untuk Virtual Account
}

export default function DedicatedPaymentPage() {
  const params = useParams<{ display_id: string }>()
  const router = useRouter()
  const {
    pendingOrder,
    updatePendingOrder,
    cancelAndRestoreCart,
    openDrawer,
  } = useCart()

  const displayIdParam = decodeURIComponent(params?.display_id ?? "")

  const [draftChannel, setDraftChannel] = useState<PaymentChannel | null>(
    "va_bca"
  )
  const [chargeResponse, setChargeResponse] =
    useState<PaymentChargeResponse | null>(null)
  const [isCharging, setIsCharging] = useState(false)
  const [isCheckingStatus, setIsCheckingStatus] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0)

  const isMatchingOrder =
    pendingOrder !== null && pendingOrder.displayId === displayIdParam

  useEffect(() => {
    if (!isMatchingOrder || !pendingOrder) return
    setRemainingSeconds(getRemainingSeconds(pendingOrder.expiresAt))
    const interval = window.setInterval(() => {
      setRemainingSeconds(getRemainingSeconds(pendingOrder.expiresAt))
    }, 1000)
    return () => window.clearInterval(interval)
  }, [isMatchingOrder, pendingOrder])

  const handleConfirmMethod = async () => {
    if (!pendingOrder || !draftChannel || isCharging) return
    setIsCharging(true)
    setStatusMessage(null)

    const nextAttempt = pendingOrder.attemptNo + 1

    try {
      const chargeRes = await storefrontApi.chargePayment(
        pendingOrder.displayId,
        {
          channel: draftChannel,
          gross_amount: pendingOrder.grossAmount,
          attempt_no: nextAttempt,
        }
      )

      setChargeResponse(chargeRes)
      updatePendingOrder({
        selectedChannel: chargeRes.instruction.channel,
        status: "pending",
        attemptNo: chargeRes.attempt_no,
        midtransOrderId: chargeRes.midtrans_order_id,
        expiresAt: chargeRes.instruction.expires_at,
      })
    } catch {
      const fallbackMidtransOrderId = `${pendingOrder.displayId}-A${nextAttempt}`
      const fallbackExpiresAt = new Date(
        Date.now() + getChannelExpiryMs(draftChannel)
      ).toISOString()

      updatePendingOrder({
        selectedChannel: draftChannel,
        status: "pending",
        attemptNo: nextAttempt,
        midtransOrderId: fallbackMidtransOrderId,
        expiresAt: fallbackExpiresAt,
      })
    } finally {
      setIsCharging(false)
    }
  }

  const handleChangeMethod = () => {
    if (!pendingOrder) return
    setDraftChannel(pendingOrder.selectedChannel ?? "va_bca")
    setChargeResponse(null)
    setStatusMessage(null)
    updatePendingOrder({
      selectedChannel: null,
      status: "awaiting_method",
    })
  }

  const handleCheckStatus = () => {
    if (isCheckingStatus) return
    setIsCheckingStatus(true)
    setStatusMessage(null)
    window.setTimeout(() => {
      setIsCheckingStatus(false)
      setStatusMessage(
        "Status: Menunggu pembayaran masuk. Gunakan tombol 'Simulasi Bayar Lunas' di bawah untuk demo."
      )
    }, 450)
  }

  const handleSimulatePaid = () => {
    if (!pendingOrder) return
    updatePendingOrder({
      status: "settlement",
    })
  }

  const handleCancelAndRestore = () => {
    cancelAndRestoreCart()
    router.push("/katalog")
    window.setTimeout(() => {
      openDrawer()
    }, 150)
  }

  // Order not found or session cleared
  if (!isMatchingOrder || !pendingOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-[#B45309]">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#01244D]">
            Pesanan{" "}
            <span className="font-mono text-[#014EA2]">#{displayIdParam}</span>{" "}
            Tidak Ditemukan di Sesi Ini
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Pesanan mungkin sudah dibatalkan, selesai dibayar, atau dibuat di perangkat lain. Anda dapat melacak status pesanan menggunakan nomor pesanan & WhatsApp/email.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {pendingOrder && (
              <Link
                href={`/checkout/payment/${pendingOrder.displayId}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#014EA2] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#01244D]"
              >
                Buka Pesanan Aktif #{pendingOrder.displayId}
              </Link>
            )}
            <Link
              href="/lacak-pesanan"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#014EA2] bg-white px-5 py-2.5 text-sm font-bold text-[#014EA2] hover:bg-[#EEF5FC]"
            >
              Lacak Pesanan
            </Link>
            <Link
              href="/katalog"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Kembali ke Katalog
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Settlement / Lunas Screen
  if (pendingOrder.status === "settlement") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 pb-24 lg:pb-12">
        <div className="rounded-2xl border border-[#15803D]/30 bg-[#ECFDF5] p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#15803D] text-white">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#15803D] border border-[#15803D]/20">
            PEMBAYARAN LUNAS TERVERIFIKASI
          </span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#01244D]">
            Terima Kasih, Pesanan Anda Sedang Diproses!
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-700">
            Bukti pembayaran resmi dan invoice Interdispo telah dikirimkan ke{" "}
            <span className="font-semibold text-[#01244D]">
              {pendingOrder.customerEmail}
            </span>{" "}
            dan WhatsApp{" "}
            <span className="font-mono font-semibold text-[#01244D]">
              {pendingOrder.customerPhone}
            </span>
            .
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-[#15803D]/20 bg-white p-4 text-left">
            <div>
              <p className="text-xs text-slate-500">Nomor Pesanan</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-[#01244D]">
                #{pendingOrder.displayId}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Metode Pembayaran</p>
              <p className="mt-0.5 text-sm font-bold text-[#01244D]">
                {pendingOrder.selectedChannel
                  ? getPaymentChannelLabel(pendingOrder.selectedChannel)
                  : "Pembayaran Online"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Dibayar</p>
              <p className="mt-0.5 font-mono text-base font-extrabold tabular-nums text-[#15803D]">
                {formatRupiah(pendingOrder.grossAmount)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/lacak-pesanan"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#014EA2] px-6 py-3 text-sm font-bold text-white hover:bg-[#01244D] transition-colors"
            >
              Lacak Status Pengiriman
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/katalog"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Belanja Lagi
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const formattedCountdown = formatCountdown(remainingSeconds)
  const nextAttemptId = `${pendingOrder.displayId}-A${pendingOrder.attemptNo + 1}`

  return (
    <div className="mx-auto max-w-[1536px] px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-12">
      {/* Flat Soft Green Confirmation Header (#ECFDF5) */}
      <div className="mb-6 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-3 py-1 text-xs font-bold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {pendingOrder.selectedChannel === null
                  ? "Pesanan Dibuat — Stok Diamankan"
                  : "Menunggu Pembayaran"}
              </span>
              <span className="font-mono text-sm font-extrabold text-[#01244D]">
                #{pendingOrder.displayId}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
              {pendingOrder.selectedChannel === null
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
                {formatRupiah(pendingOrder.grossAmount)}
              </p>
            </div>

            <div className="rounded-xl border border-[#15803D]/20 bg-white px-4 py-2.5">
              <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <Clock className="h-3 w-3 text-[#B45309]" />
                Batas Waktu Bayar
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

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: 2-State Midtrans Core API Inline Payment */}
        <div className="lg:col-span-7">
          {pendingOrder.selectedChannel === null ? (
            <PaymentMethodList
              selected={draftChannel}
              onSelect={setDraftChannel}
              onConfirm={handleConfirmMethod}
              grossAmount={pendingOrder.grossAmount}
              isSubmitting={isCharging}
              nextAttemptId={nextAttemptId}
            />
          ) : (
            <PaymentInstructionPanel
              channel={
                chargeResponse?.instruction.channel ??
                pendingOrder.selectedChannel
              }
              displayId={chargeResponse?.display_id ?? pendingOrder.displayId}
              midtransOrderId={
                chargeResponse?.midtrans_order_id ??
                pendingOrder.midtransOrderId ??
                `${pendingOrder.displayId}-A${Math.max(1, pendingOrder.attemptNo)}`
              }
              grossAmount={
                chargeResponse?.gross_amount ?? pendingOrder.grossAmount
              }
              remainingFormatted={formattedCountdown}
              onChangeMethod={handleChangeMethod}
              onSimulatePaid={handleSimulatePaid}
              onCheckStatus={handleCheckStatus}
              isCheckingStatus={isCheckingStatus}
              statusMessage={statusMessage}
            />
          )}
        </div>

        {/* Right Column: Order Summary & Guest Payment Recovery */}
        <aside className="space-y-5 lg:col-span-5">
          {/* Summary Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 border-b border-slate-200 pb-3 text-base font-bold text-[#01244D]">
              <Package className="h-4 w-4 text-[#014EA2]" />
              Detail Pesanan
            </h2>

            <ul className="divide-y divide-slate-100 py-3">
              {pendingOrder.items.map((item) => (
                <li
                  key={item.sku}
                  className="flex items-start justify-between gap-3 py-2 first:pt-0 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#01244D] line-clamp-1">
                      {item.product.shortName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.quantity}x{" "}
                      {item.variantLabel ? `• ${item.variantLabel}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-slate-800">
                    {formatRupiah(item.unitPrice * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs sm:text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatRupiah(pendingOrder.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  Ongkir ({pendingOrder.courierName} {pendingOrder.serviceName})
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {pendingOrder.shippingFee === 0
                    ? "GRATIS"
                    : formatRupiah(pendingOrder.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Asuransi Medis</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatRupiah(pendingOrder.insuranceFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-[#01244D]">
                <span>Total Tagihan</span>
                <span className="font-mono text-base font-extrabold tabular-nums text-[#014EA2]">
                  {formatRupiah(pendingOrder.grossAmount)}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-xl bg-[#F8FAFC] p-3.5 text-xs text-slate-600">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#014EA2]" />
                <span>
                  <strong className="text-[#01244D]">
                    {pendingOrder.customerName}
                  </strong>{" "}
                  ({pendingOrder.customerPhone}) — {pendingOrder.shippingAddress}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 shrink-0 text-[#048987]" />
                <span>
                  Kurir: {pendingOrder.courierName} {pendingOrder.serviceName}
                </span>
              </p>
            </div>
          </div>

          {/* Guest Payment Recovery Card */}
          <div className="rounded-2xl border border-[#014EA2]/20 bg-[#EEF5FC] p-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#014EA2]" />
              <div className="text-xs sm:text-sm text-[#01244D]">
                <p className="font-bold">Aman Jika Tab Tertutup (Guest Recovery)</p>
                <p className="mt-1 text-slate-700 leading-relaxed">
                  Link pembayaran resmi telah dikirim ke{" "}
                  <span className="font-semibold">
                    {pendingOrder.customerEmail}
                  </span>{" "}
                  & WhatsApp Anda. Anda bisa membuka ulang halaman ini kapan saja selama batas waktu berlaku.
                </p>
              </div>
            </div>

            <div className="border-t border-[#014EA2]/15 pt-3 space-y-2">
              <p className="text-xs font-medium text-slate-600">
                Salah alamat atau ingin mengubah isi keranjang?
              </p>
              <button
                type="button"
                onClick={handleCancelAndRestore}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DD0E1A]/40 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#DD0E1A] hover:bg-red-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DD0E1A]"
              >
                <RotateCcw className="h-4 w-4" />
                Batalkan & Kembalikan Cart
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
