"use client"

import { useMemo, useState } from "react"
import { Building2, ChevronDown, ChevronUp, CreditCard, Loader2, QrCode, ShieldCheck, Smartphone } from "lucide-react"
import type { PaymentChannelConfig, PaymentChannelGroup } from "@interdispo/shared-types"
import type { PaymentChannel } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"
import { PaymentBrandLogo } from "./PaymentBrandLogo"
import {
  PaymentChannelsSkeleton,
  PaymentChannelsUnavailable,
  usePaymentChannels,
} from "./usePaymentChannels"

export interface PaymentExpiryDurations {
  qrisExpiryMinutes?: number
  ewalletExpiryMinutes?: number
  vaExpiryMinutes?: number
}

const GROUP_TITLES: Record<PaymentChannelGroup, string> = {
  qris: "QRIS (Instan)",
  va: "Virtual Account (Cek Otomatis)",
  ewallet: "E-Wallet Instan",
  card: "Kartu Kredit / Debit",
}

function formatExpiryLabel(minutes: number): string {
  if (minutes >= 60 && minutes % 60 === 0) {
    return `Berlaku ${minutes / 60} jam`
  }
  return `Berlaku ${minutes} menit`
}

/** Masa berlaku dari CMS Pengaturan Pembayaran; null bila tidak diatur (label disembunyikan). */
function getGroupExpiryMinutes(
  group: PaymentChannelGroup,
  expiryMinutes?: PaymentExpiryDurations
): number | null {
  if (group === "qris") return expiryMinutes?.qrisExpiryMinutes ?? null
  if (group === "ewallet") return expiryMinutes?.ewalletExpiryMinutes ?? null
  if (group === "va") return expiryMinutes?.vaExpiryMinutes ?? null
  return null
}

export function getPaymentChannelLabel(
  channel: PaymentChannel,
  channels?: PaymentChannelConfig[]
): string {
  const found = channels?.find((opt) => opt.id === channel)
  return found ? found.label : channel.toUpperCase()
}

/** Badge singkat kanal (mis. "BCA") dari CMS Pengaturan Pembayaran. */
export function getPaymentChannelShortBadge(
  channel: PaymentChannel,
  channels?: PaymentChannelConfig[]
): string {
  return channels?.find((opt) => opt.id === channel)?.shortBadge || channel.toUpperCase()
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
  const { channels: loadedChannels, error } = usePaymentChannels(channels)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    qris: true,
    ewallet: false,
    va: false,
    card: false,
  })

  const activeChannels = useMemo(() => {
    return (loadedChannels ?? [])
      .filter((ch) => ch.enabled !== false)
      .slice()
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
  }, [loadedChannels])

  const grouped = useMemo(() => {
    // Urutan grup mengikuti urutan kanal (sortOrder) dari CMS.
    const groupOrder = [...new Set(activeChannels.map((ch) => ch.group))]
    return groupOrder.map((groupId) => {
      const mins = getGroupExpiryMinutes(groupId, expiryMinutes)
      return {
        id: groupId,
        title: GROUP_TITLES[groupId] ?? groupId,
        expiryLabel: mins ? formatExpiryLabel(mins) : null,
        options: activeChannels.filter((ch) => ch.group === groupId),
      }
    })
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

      {loadedChannels === null ? (
        <PaymentChannelsSkeleton rows={5} variant="grouped" />
      ) : grouped.length === 0 ? (
        <PaymentChannelsUnavailable error={error} />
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
                        logoUrl={opt.logoUrl}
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
