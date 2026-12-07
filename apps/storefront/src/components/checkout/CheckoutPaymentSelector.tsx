"use client"

import { useMemo, useState } from "react"
import type { PaymentChannelConfig } from "@interdispo/shared-types"
import type { PaymentChannel } from "@/lib/data/types"
import { PaymentBrandLogo } from "./PaymentBrandLogo"
import { PaymentSelectorModal } from "./PaymentSelectorModal"
import {
  PaymentChannelsSkeleton,
  PaymentChannelsUnavailable,
  usePaymentChannels,
} from "./usePaymentChannels"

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
  const { channels: loadedChannels, error } = usePaymentChannels()
  const channels = useMemo(() => loadedChannels ?? [], [loadedChannels])
  const [isModalOpen, setIsModalOpen] = useState(false)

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

      {loadedChannels === null ? (
        <PaymentChannelsSkeleton />
      ) : quickChannels.length === 0 ? (
        <PaymentChannelsUnavailable error={error} />
      ) : (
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
      )}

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
