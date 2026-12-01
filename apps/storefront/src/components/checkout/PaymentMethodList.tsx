"use client"

import { Building2, Loader2, QrCode, ShieldCheck, Smartphone } from "lucide-react"
import type { PaymentChannel } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"

interface ChannelOption {
  id: PaymentChannel
  label: string
  shortBadge: string
  badgeColor: string
  subtitle: string
  expiryNote: string
}

interface ChannelGroup {
  id: string
  title: string
  expiryLabel: string
  icon: "qr" | "bank" | "wallet"
  options: ChannelOption[]
}

const PAYMENT_GROUPS: ChannelGroup[] = [
  {
    id: "qris",
    title: "QRIS (Instan)",
    expiryLabel: "Berlaku 15 menit",
    icon: "qr",
    options: [
      {
        id: "qris",
        label: "QRIS — Semua E-Wallet & m-Banking",
        shortBadge: "QRIS",
        badgeColor: "bg-[#01244D] text-white",
        subtitle: "Scan langsung dari GoPay, OVO, DANA, ShopeePay, BCA Mobile, Livin', BRImo",
        expiryNote: "15 menit",
      },
    ],
  },
  {
    id: "va",
    title: "Virtual Account (Cek Otomatis)",
    expiryLabel: "Berlaku 2 jam",
    icon: "bank",
    options: [
      {
        id: "va_bca",
        label: "BCA Virtual Account",
        shortBadge: "BCA",
        badgeColor: "bg-[#014EA2] text-white",
        subtitle: "Transfer via m-BCA, myBCA, KlikBCA, atau ATM BCA",
        expiryNote: "2 jam",
      },
      {
        id: "va_mandiri",
        label: "Mandiri Bill / Virtual Account",
        shortBadge: "MANDIRI",
        badgeColor: "bg-[#01244D] text-white",
        subtitle: "Bayar via Livin' by Mandiri atau ATM Mandiri (Multipayment)",
        expiryNote: "2 jam",
      },
      {
        id: "va_bni",
        label: "BNI Virtual Account",
        shortBadge: "BNI",
        badgeColor: "bg-[#048987] text-white",
        subtitle: "Transfer via wondr by BNI, BNI Mobile Banking, atau ATM BNI",
        expiryNote: "2 jam",
      },
      {
        id: "va_bri",
        label: "BRI Virtual Account (BRIVA)",
        shortBadge: "BRI",
        badgeColor: "bg-[#014EA2] text-white",
        subtitle: "Transfer via BRImo, Internet Banking BRI, atau ATM BRI",
        expiryNote: "2 jam",
      },
      {
        id: "va_permata",
        label: "Permata Virtual Account",
        shortBadge: "PERMATA",
        badgeColor: "bg-[#15803D] text-white",
        subtitle: "Transfer via PermataME atau jaringan ATM Bersama / Prima",
        expiryNote: "2 jam",
      },
    ],
  },
  {
    id: "ewallet",
    title: "E-Wallet Instan",
    expiryLabel: "Berlaku 15 menit",
    icon: "wallet",
    options: [
      {
        id: "gopay",
        label: "GoPay",
        shortBadge: "GOPAY",
        badgeColor: "bg-[#048987] text-white",
        subtitle: "Buka langsung aplikasi Gojek/GoPay atau scan kode QR",
        expiryNote: "15 menit",
      },
      {
        id: "shopeepay",
        label: "ShopeePay",
        shortBadge: "SHOPEE",
        badgeColor: "bg-[#DD0E1A] text-white",
        subtitle: "Buka langsung aplikasi ShopeePay atau scan kode QR",
        expiryNote: "15 menit",
      },
    ],
  },
]

export function getPaymentChannelLabel(channel: PaymentChannel): string {
  for (const group of PAYMENT_GROUPS) {
    const found = group.options.find((opt) => opt.id === channel)
    if (found) return found.label
  }
  return channel.toUpperCase()
}

export interface PaymentMethodListProps {
  selected: PaymentChannel | null
  onSelect: (channel: PaymentChannel) => void
  onConfirm: () => void
  grossAmount: number
  isSubmitting?: boolean
  nextAttemptId: string
}

export function PaymentMethodList({
  selected,
  onSelect,
  onConfirm,
  grossAmount,
  isSubmitting = false,
  nextAttemptId,
}: PaymentMethodListProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-5 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#01244D]">
            Pilih Metode Pembayaran
          </h2>
          <span className="rounded-full bg-[#EEF5FC] px-3 py-1 text-xs font-semibold text-[#014EA2]">
            Verifikasi Otomatis
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Kode bayar (VA, QRIS, atau Deeplink E-Wallet) akan ditampilkan langsung di halaman ini tanpa popup.
        </p>
      </div>

      <div className="space-y-6" role="radiogroup" aria-label="Metode Pembayaran">
        {PAYMENT_GROUPS.map((group) => (
          <div key={group.id} className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                {group.icon === "qr" && <QrCode className="h-4 w-4 text-[#014EA2]" />}
                {group.icon === "bank" && <Building2 className="h-4 w-4 text-[#014EA2]" />}
                {group.icon === "wallet" && <Smartphone className="h-4 w-4 text-[#048987]" />}
                {group.title}
              </h3>
              <span className="text-xs font-medium text-slate-500">
                {group.expiryLabel}
              </span>
            </div>

            <div className="space-y-2">
              {group.options.map((opt) => {
                const isSelected = selected === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isSubmitting}
                    onClick={() => onSelect(opt.id)}
                    className={`flex min-h-[56px] w-full items-center gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2] disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSelected
                        ? "border-[#014EA2] bg-[#EEF5FC]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        isSelected
                          ? "border-[#014EA2] bg-[#014EA2]"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && (
                        <span className="h-2 w-2 rounded-full bg-white" />
                      )}
                    </span>

                    <span
                      className={`inline-flex h-8 w-16 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tracking-wide ${opt.badgeColor}`}
                    >
                      {opt.shortBadge}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#01244D]">
                        {opt.label}
                      </p>
                      <p className="truncate text-xs text-slate-600">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-slate-200 pt-5 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600">Total yang akan dibayar</span>
          <span className="font-mono text-lg font-extrabold tabular-nums text-[#01244D]">
            {formatRupiah(grossAmount)}
          </span>
        </div>

        <button
          type="button"
          disabled={!selected || isSubmitting}
          onClick={onConfirm}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#014EA2] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#01244D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Membuat Instruksi Pembayaran...
            </>
          ) : (
            "Tampilkan Instruksi Pembayaran"
          )}
        </button>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#048987]" />
          Transaksi aman terenkripsi • Referensi attempt{" "}
          <span className="font-mono font-semibold text-slate-700">
            {nextAttemptId}
          </span>
        </p>
      </div>
    </div>
  )
}
