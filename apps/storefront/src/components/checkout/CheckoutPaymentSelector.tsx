"use client"

import { useEffect, useMemo, useState } from "react"
import type { PaymentChannelConfig } from "@interdispo/shared-types"
import type { PaymentChannel } from "@/lib/data/types"
import { PaymentBrandLogo } from "./PaymentBrandLogo"
import { PaymentSelectorModal } from "./PaymentSelectorModal"

const FALLBACK_CHANNELS: PaymentChannelConfig[] = [
  {
    id: "qris",
    group: "qris",
    label: "QRIS (DANA, OVO, GoPay, m-Banking)",
    shortBadge: "QRIS",
    badgeColor: "#01244D",
    subtitle: "Scan langsung dari semua e-wallet & m-Banking",
    feeLabel: "",
    settlement: "Instan",
    description: "QRIS standar nasional",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "gopay",
    group: "ewallet",
    label: "GoPay",
    shortBadge: "GOPAY",
    badgeColor: "#048987",
    subtitle: "Bayar langsung via aplikasi Gojek / GoPay",
    feeLabel: "",
    settlement: "Instan",
    description: "GoPay",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "shopeepay",
    group: "ewallet",
    label: "ShopeePay",
    shortBadge: "SHOPEE",
    badgeColor: "#DD0E1A",
    subtitle: "Bayar langsung via aplikasi ShopeePay",
    feeLabel: "",
    settlement: "Instan",
    description: "ShopeePay",
    enabled: true,
    sortOrder: 3,
  },
  {
    id: "va_bca",
    group: "va",
    label: "BCA Virtual Account",
    shortBadge: "BCA",
    badgeColor: "#014EA2",
    subtitle: "m-BCA, myBCA, KlikBCA, ATM BCA",
    feeLabel: "",
    settlement: "Otomatis",
    description: "BCA Virtual Account",
    enabled: true,
    sortOrder: 4,
  },
  {
    id: "va_mandiri",
    group: "va",
    label: "Mandiri Virtual Account",
    shortBadge: "MANDIRI",
    badgeColor: "#01244D",
    subtitle: "Livin' by Mandiri atau ATM Mandiri",
    feeLabel: "",
    settlement: "Otomatis",
    description: "Mandiri Bill Payment",
    enabled: true,
    sortOrder: 5,
  },
  {
    id: "va_bni",
    group: "va",
    label: "BNI Virtual Account",
    shortBadge: "BNI",
    badgeColor: "#048987",
    subtitle: "wondr by BNI, BNI Mobile, ATM BNI",
    feeLabel: "",
    settlement: "Otomatis",
    description: "BNI Virtual Account",
    enabled: true,
    sortOrder: 6,
  },
  {
    id: "va_bri",
    group: "va",
    label: "BRI Virtual Account (BRIVA)",
    shortBadge: "BRI",
    badgeColor: "#014EA2",
    subtitle: "BRImo, Internet Banking BRI, ATM BRI",
    feeLabel: "",
    settlement: "Otomatis",
    description: "BRI Virtual Account",
    enabled: true,
    sortOrder: 7,
  },
  {
    id: "va_permata",
    group: "va",
    label: "Permata Virtual Account",
    shortBadge: "PERMATA",
    badgeColor: "#15803D",
    subtitle: "PermataME & transfer dari bank lainnya",
    feeLabel: "",
    settlement: "Otomatis",
    description: "Permata Virtual Account",
    enabled: true,
    sortOrder: 8,
  },
  {
    id: "va_cimb",
    group: "va",
    label: "CIMB Niaga Virtual Account",
    shortBadge: "CIMB",
    badgeColor: "#B91C1C",
    subtitle: "OCTO Mobile, OCTO Clicks, ATM CIMB",
    feeLabel: "",
    settlement: "Otomatis",
    description: "CIMB Niaga Virtual Account",
    enabled: true,
    sortOrder: 9,
  },
  {
    id: "va_bsi",
    group: "va",
    label: "BSI Virtual Account",
    shortBadge: "BSI",
    badgeColor: "#048987",
    subtitle: "BYOND by BSI, BSI Mobile, ATM BSI",
    feeLabel: "",
    settlement: "Otomatis",
    description: "BSI Virtual Account",
    enabled: true,
    sortOrder: 10,
  },
  {
    id: "va_danamon",
    group: "va",
    label: "Danamon Virtual Account",
    shortBadge: "DANAMON",
    badgeColor: "#D97706",
    subtitle: "D-Bank PRO & jaringan ATM Bersama",
    feeLabel: "",
    settlement: "Otomatis",
    description: "Danamon Virtual Account",
    enabled: true,
    sortOrder: 11,
  },
  {
    id: "va_seabank",
    group: "va",
    label: "SeaBank Virtual Account",
    shortBadge: "SEABANK",
    badgeColor: "#EA580C",
    subtitle: "Aplikasi SeaBank via jaringan VA",
    feeLabel: "",
    settlement: "Otomatis",
    description: "SeaBank Virtual Account",
    enabled: true,
    sortOrder: 12,
  },
  {
    id: "va_saqu",
    group: "va",
    label: "Bank Saqu Virtual Account",
    shortBadge: "SAQU",
    badgeColor: "#0F172A",
    subtitle: "Aplikasi Bank Saqu & ATM Bersama",
    feeLabel: "",
    settlement: "Otomatis",
    description: "Bank Saqu Virtual Account",
    enabled: true,
    sortOrder: 13,
  },
  {
    id: "va_other",
    group: "va",
    label: "Bank Lainnya (ATM Bersama / Prima)",
    shortBadge: "LAINNYA",
    badgeColor: "#15803D",
    subtitle: "Transfer dari bank lain via Permata VA",
    feeLabel: "",
    settlement: "Otomatis",
    description: "Bank Lainnya Virtual Account",
    enabled: true,
    sortOrder: 14,
  },
]

const QUICK_ORDER: PaymentChannel[] = ["qris", "gopay", "va_bca", "va_mandiri"]

export interface CheckoutPaymentSelectorProps {
  selected: PaymentChannel
  onSelect: (channel: PaymentChannel) => void
}

/**
 * Compact Tokopedia/Ruparupa-style payment picker in the checkout sidebar
 * showing 4 quick options + "Lihat Semua" modal.
 */
export function CheckoutPaymentSelector({
  selected,
  onSelect,
}: CheckoutPaymentSelectorProps) {
  const [channels, setChannels] = useState<PaymentChannelConfig[]>(FALLBACK_CHANNELS)
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch("/api/store/interdispo/store-settings", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null
        const data = (await res.json()) as { paymentMethods?: PaymentChannelConfig[] }
        return Array.isArray(data.paymentMethods) ? data.paymentMethods : null
      })
      .then((list) => {
        if (!cancelled && list && list.length > 0) {
          setChannels(list)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const quickChannels = useMemo(() => {
    const enabled = channels.filter((c) => c.enabled !== false)
    const quickList: PaymentChannelConfig[] = []
    const selectedOpt = enabled.find((c) => c.id === selected)

    if (selectedOpt && !QUICK_ORDER.includes(selected)) {
      quickList.push(selectedOpt)
    }
    for (const id of QUICK_ORDER) {
      if (quickList.length >= 4) break
      const found = enabled.find((c) => c.id === id)
      if (found && !quickList.some((q) => q.id === found.id)) {
        quickList.push(found)
      }
    }
    for (const ch of enabled) {
      if (quickList.length >= 4) break
      if (!quickList.some((q) => q.id === ch.id)) quickList.push(ch)
    }
    return quickList
  }, [channels, selected])

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#01244D]">Metode Pembayaran</h3>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="text-xs font-bold text-[#048987] hover:underline"
        >
          Lihat Semua
        </button>
      </div>

      <div className="space-y-1.5" role="radiogroup" aria-label="Metode Pembayaran">
        {quickChannels.map((opt) => {
          const id = opt.id as PaymentChannel
          const isSelected = selected === id
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(id)}
              className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                isSelected
                  ? "border-[#048987] bg-[#F0FBFB]"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <PaymentBrandLogo
                  channel={opt.id}
                  shortBadge={opt.shortBadge}
                  size="sm"
                />
                <span className="truncate text-xs font-semibold text-[#01244D]">
                  {opt.label}
                </span>
              </div>

              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                  isSelected
                    ? "border-[#048987] bg-[#048987]"
                    : "border-slate-300 bg-white"
                }`}
              >
                {isSelected && (
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                )}
              </span>
            </button>
          )
        })}
      </div>

      <PaymentSelectorModal
        open={isModalOpen}
        channels={channels}
        selected={selected}
        onClose={() => setIsModalOpen(false)}
        onConfirm={(ch) => {
          onSelect(ch)
          setIsModalOpen(false)
        }}
      />
    </div>
  )
}
