"use client"

import { useEffect, useMemo, useState } from "react"
import { Building2, ChevronDown, ChevronUp, CreditCard, Loader2, QrCode, ShieldCheck, Smartphone } from "lucide-react"
import type { PaymentChannelConfig, PaymentChannelGroup } from "@interdispo/shared-types"
import type { PaymentChannel } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"
import { PaymentBrandLogo } from "./PaymentBrandLogo"

export interface PaymentExpiryDurations {
  qrisExpiryMinutes?: number
  ewalletExpiryMinutes?: number
  vaExpiryMinutes?: number
}

const DEFAULT_FALLBACK_CHANNELS: PaymentChannelConfig[] = [
  {
    id: "qris",
    group: "qris",
    label: "QRIS — Semua E-Wallet & m-Banking",
    shortBadge: "QRIS",
    badgeColor: "bg-[#01244D] text-white",
    subtitle: "Scan langsung dari GoPay, OVO, DANA, ShopeePay, BCA Mobile, Livin', BRImo",
    feeLabel: "Gratis",
    settlement: "Instan",
    description: "QRIS standar nasional",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "va_bca",
    group: "va",
    label: "BCA Virtual Account",
    shortBadge: "BCA",
    badgeColor: "bg-[#014EA2] text-white",
    subtitle: "Transfer via m-BCA, myBCA, KlikBCA, atau ATM BCA",
    feeLabel: "Gratis",
    settlement: "Otomatis",
    description: "Virtual Account BCA",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "va_mandiri",
    group: "va",
    label: "Mandiri Bill / Virtual Account",
    shortBadge: "MANDIRI",
    badgeColor: "bg-[#01244D] text-white",
    subtitle: "Bayar via Livin' by Mandiri atau ATM Mandiri (Multipayment)",
    feeLabel: "Gratis",
    settlement: "Otomatis",
    description: "Mandiri Bill Payment",
    enabled: true,
    sortOrder: 3,
  },
  {
    id: "va_bni",
    group: "va",
    label: "BNI Virtual Account",
    shortBadge: "BNI",
    badgeColor: "bg-[#048987] text-white",
    subtitle: "Transfer via wondr by BNI, BNI Mobile Banking, atau ATM BNI",
    feeLabel: "Gratis",
    settlement: "Otomatis",
    description: "Virtual Account BNI",
    enabled: true,
    sortOrder: 4,
  },
  {
    id: "va_bri",
    group: "va",
    label: "BRI Virtual Account (BRIVA)",
    shortBadge: "BRI",
    badgeColor: "bg-[#014EA2] text-white",
    subtitle: "Transfer via BRImo, Internet Banking BRI, atau ATM BRI",
    feeLabel: "Gratis",
    settlement: "Otomatis",
    description: "Virtual Account BRI",
    enabled: true,
    sortOrder: 5,
  },
  {
    id: "va_permata",
    group: "va",
    label: "Permata Virtual Account",
    shortBadge: "PERMATA",
    badgeColor: "bg-[#15803D] text-white",
    subtitle: "Transfer via PermataME atau jaringan ATM Bersama / Prima",
    feeLabel: "Gratis",
    settlement: "Otomatis",
    description: "Virtual Account Permata",
    enabled: true,
    sortOrder: 6,
  },
  {
    id: "gopay",
    group: "ewallet",
    label: "GoPay",
    shortBadge: "GOPAY",
    badgeColor: "bg-[#048987] text-white",
    subtitle: "Buka langsung aplikasi Gojek/GoPay atau scan kode QR",
    feeLabel: "Gratis",
    settlement: "Instan",
    description: "Pembayaran GoPay",
    enabled: true,
    sortOrder: 7,
  },
  {
    id: "shopeepay",
    group: "ewallet",
    label: "ShopeePay",
    shortBadge: "SHOPEE",
    badgeColor: "bg-[#DD0E1A] text-white",
    subtitle: "Buka langsung aplikasi ShopeePay atau scan kode QR",
    feeLabel: "Gratis",
    settlement: "Instan",
    description: "Pembayaran ShopeePay",
    enabled: true,
    sortOrder: 8,
  },
]

const GROUP_META: Record<
  PaymentChannelGroup,
  { title: string; defaultMinutes: number }
> = {
  qris: { title: "QRIS (Instan)", defaultMinutes: 15 },
  va: { title: "Virtual Account (Cek Otomatis)", defaultMinutes: 120 },
  ewallet: { title: "E-Wallet Instan", defaultMinutes: 15 },
  card: { title: "Kartu Kredit / Debit", defaultMinutes: 30 },
}

const GROUP_ORDER: PaymentChannelGroup[] = ["qris", "ewallet", "va", "card"]

function formatExpiryLabel(minutes: number): string {
  if (minutes >= 60 && minutes % 60 === 0) {
    return `Berlaku ${minutes / 60} jam`
  }
  return `Berlaku ${minutes} menit`
}

function getGroupExpiryMinutes(
  group: PaymentChannelGroup,
  expiryMinutes?: PaymentExpiryDurations
): number {
  if (group === "qris") {
    return expiryMinutes?.qrisExpiryMinutes ?? GROUP_META.qris.defaultMinutes
  }
  if (group === "ewallet") {
    return expiryMinutes?.ewalletExpiryMinutes ?? GROUP_META.ewallet.defaultMinutes
  }
  if (group === "va") {
    return expiryMinutes?.vaExpiryMinutes ?? GROUP_META.va.defaultMinutes
  }
  return GROUP_META.card.defaultMinutes
}

export function getPaymentChannelLabel(
  channel: PaymentChannel,
  channels?: PaymentChannelConfig[]
): string {
  const source = channels && channels.length > 0 ? channels : DEFAULT_FALLBACK_CHANNELS
  const found = source.find((opt) => opt.id === channel)
  return found ? found.label : channel.toUpperCase()
}

export interface PaymentMethodListProps {
  selected: PaymentChannel | null
  onSelect: (channel: PaymentChannel) => void
  onConfirm: () => void
  grossAmount: number
  isSubmitting?: boolean
  nextAttemptId: string
  channels?: PaymentChannelConfig[]
  expiryMinutes?: PaymentExpiryDurations
}

export function PaymentMethodList({
  selected,
  onSelect,
  onConfirm,
  grossAmount,
  isSubmitting = false,
  nextAttemptId,
  channels,
  expiryMinutes,
}: PaymentMethodListProps) {
  const [fetchedChannels, setFetchedChannels] = useState<PaymentChannelConfig[] | null>(
    null
  )
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    qris: true,
    ewallet: false,
    va: false,
    card: false,
  })

  useEffect(() => {
    if (channels !== undefined) return
    let cancelled = false
    fetch("/api/store/interdispo/store-settings", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null
        const data = (await res.json()) as { paymentMethods?: PaymentChannelConfig[] }
        return Array.isArray(data.paymentMethods) ? data.paymentMethods : null
      })
      .then((list) => {
        if (!cancelled && list) setFetchedChannels(list)
      })
      .catch(() => {
        // Keep default fallback channels
      })
    return () => {
      cancelled = true
    }
  }, [channels])

  const activeChannels = useMemo(() => {
    const raw = channels ?? fetchedChannels ?? DEFAULT_FALLBACK_CHANNELS
    return raw
      .filter((ch) => ch.enabled !== false)
      .slice()
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
  }, [channels, fetchedChannels])

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((groupId) => {
      const options = activeChannels.filter((ch) => ch.group === groupId)
      const mins = getGroupExpiryMinutes(groupId, expiryMinutes)
      return {
        id: groupId,
        title: GROUP_META[groupId].title,
        expiryLabel: formatExpiryLabel(mins),
        options,
      }
    }).filter((g) => g.options.length > 0)
  }, [activeChannels, expiryMinutes])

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

      {grouped.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Belum ada metode pembayaran yang diaktifkan oleh toko. Silakan hubungi layanan pelanggan Interdispo.
        </div>
      ) : (
        <div className="space-y-3" role="radiogroup" aria-label="Metode Pembayaran">
          {grouped.map((group) => {
            const isOpen = expandedGroups[group.id] ?? false
            return (
            <div key={group.id} className="rounded-xl border border-slate-200 p-3.5">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() =>
                  setExpandedGroups({
                    qris: group.id === "qris" ? !isOpen : false,
                    ewallet: group.id === "ewallet" ? !isOpen : false,
                    va: group.id === "va" ? !isOpen : false,
                    card: group.id === "card" ? !isOpen : false,
                  })
                }
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                  {group.id === "qris" && <QrCode className="h-4 w-4 text-[#014EA2]" />}
                  {group.id === "va" && <Building2 className="h-4 w-4 text-[#014EA2]" />}
                  {group.id === "ewallet" && <Smartphone className="h-4 w-4 text-[#048987]" />}
                  {group.id === "card" && <CreditCard className="h-4 w-4 text-[#014EA2]" />}
                  {group.title}
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    {group.options.length}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    {group.expiryLabel}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </span>
              </button>

              {isOpen && (
              <div className="mt-3 space-y-2">
                {group.options.map((opt) => {
                  const channelId = opt.id as PaymentChannel
                  const isSelected = selected === channelId
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isSubmitting}
                      onClick={() => onSelect(channelId)}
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

                      <PaymentBrandLogo
                        channel={opt.id}
                        shortBadge={opt.shortBadge}
                        size="md"
                      />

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
              )}
            </div>
            )
          })}
        </div>
      )}

      <div className="mt-6 border-t border-slate-200 pt-5 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600">Total yang akan dibayar</span>
          <span className="font-mono text-lg font-extrabold tabular-nums text-[#01244D]">
            {formatRupiah(grossAmount)}
          </span>
        </div>

        <button
          type="button"
          disabled={!selected || isSubmitting || grouped.length === 0}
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
