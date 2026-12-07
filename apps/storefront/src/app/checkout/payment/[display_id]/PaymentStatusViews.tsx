"use client"

import Link from "next/link"
import type { PaymentAttemptStatus, PaymentChannelConfig } from "@interdispo/shared-types"
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Loader2, XCircle } from "lucide-react"
import { formatRupiah } from "@/lib/data/format"
import type { PaymentChannel } from "@/lib/api/types"
import { getPaymentChannelLabel } from "@/components/checkout/PaymentMethodList"
import { useStoreName } from "@/context/StoreSettingsContext"

export function OrderLoadingView({ displayId }: { displayId: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#014EA2]" />
        <p className="mt-4 text-sm font-semibold text-[#01244D]">
          Memuat detail pembayaran pesanan{" "}
          <span className="font-mono text-[#014EA2]">#{displayId}</span>...
        </p>
      </div>
    </div>
  )
}

export function OrderNotFoundView({
  displayId,
  activeDisplayId,
  errorMessage,
}: {
  displayId: string
  activeDisplayId?: string | null
  errorMessage?: string | null
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-[#B45309]">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#01244D]">
          Pesanan{" "}
          <span className="font-mono text-[#014EA2]">#{displayId}</span>{" "}
          Tidak Ditemukan
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          {errorMessage ||
            "Pesanan mungkin sudah dibatalkan, tidak memiliki akses token yang valid, atau belum dibuat."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {activeDisplayId && activeDisplayId !== displayId && (
            <Link
              href={`/checkout/payment/${activeDisplayId}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#014EA2] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#01244D]"
            >
              Buka Pesanan Aktif #{activeDisplayId}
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

export function OrderSettledView({
  displayId,
  customerEmail,
  customerPhone,
  selectedChannel,
  grossAmount,
  channels,
}: {
  displayId: string
  customerEmail: string
  customerPhone: string
  selectedChannel: PaymentChannel | null
  grossAmount: number
  channels?: PaymentChannelConfig[]
}) {
  const storeName = useStoreName()
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 pb-24 lg:pb-12">
      <div className="rounded-2xl border border-[#15803D]/30 bg-[#ECFDF5] p-6 sm:p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#15803D] text-white">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#15803D] border border-[#15803D]/20">
          PEMBAYARAN BERHASIL
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#01244D]">
          Terima Kasih, Pesanan Anda Sedang Diproses!
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-700">
          Bukti pembayaran resmi dan invoice {storeName} telah dikirimkan ke{" "}
          <span className="font-semibold text-[#01244D]">{customerEmail}</span>{" "}
          dan WhatsApp{" "}
          <span className="font-mono font-semibold text-[#01244D]">
            {customerPhone}
          </span>
          .
        </p>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-[#15803D]/20 bg-white p-4 text-left">
          <div>
            <p className="text-xs text-slate-500">Nomor Pesanan</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#01244D]">
              #{displayId}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Metode Pembayaran</p>
            <p className="mt-0.5 text-sm font-bold text-[#01244D]">
              {selectedChannel
                ? getPaymentChannelLabel(selectedChannel, channels)
                : "Pembayaran Online"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Dibayar</p>
            <p className="mt-0.5 font-mono text-base font-extrabold tabular-nums text-[#15803D]">
              {formatRupiah(grossAmount)}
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

export function OrderTerminatedView({
  displayId,
  status,
  grossAmount,
}: {
  displayId: string
  status: PaymentAttemptStatus
  grossAmount: number
}) {
  const isExpired = status === "expire"
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 pb-24 lg:pb-12">
      <div className="rounded-2xl border border-red-200 bg-red-50/70 p-6 sm:p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#DD0E1A] text-white">
          {isExpired ? <Clock className="h-9 w-9" /> : <XCircle className="h-9 w-9" />}
        </div>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#DD0E1A] border border-red-200">
          {isExpired ? "BATAS WAKTU PEMBAYARAN BERAKHIR" : "PEMBAYARAN DIBATALKAN"}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#01244D]">
          Pesanan <span className="font-mono">#{displayId}</span>{" "}
          {isExpired ? "Kedaluwarsa" : "Dibatalkan"}
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-700">
          Tagihan sebesar{" "}
          <span className="font-mono font-bold text-[#01244D]">
            {formatRupiah(grossAmount)}
          </span>{" "}
          tidak lagi aktif dan reservasi stok telah dilepaskan. Silakan buat pesanan baru dari katalog.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/katalog"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#014EA2] px-6 py-3 text-sm font-bold text-white hover:bg-[#01244D] transition-colors"
          >
            Belanja Kembali di Katalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
