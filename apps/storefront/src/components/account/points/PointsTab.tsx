"use client"

import { Clock, Coins, Hourglass, Info } from "lucide-react"
import type { PointsLedgerEntry, PointsSummary } from "@interdispo/shared-types"
import { EmptyStateCard, SkeletonRegion, StatusBadge } from "@/components/ui"
import { PointsHistoryRowsSkeleton, StatCardsSkeleton } from "../AccountSkeletons"
import { formatRupiah } from "@/lib/data/format"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { usePointsHistory, usePointsSummary } from "./usePointsSummary"
import {
  POINTS_STATUS_META,
  formatPoints,
  formatPointsDate,
  pointsEntryTitle,
} from "./points-labels"

function entryNote(entry: PointsLedgerEntry): string | null {
  if (entry.status === "pending" && entry.entryType === "earn") {
    return entry.activatesAt
      ? `Aktif sekitar ${formatPointsDate(entry.activatesAt)}`
      : "Aktif setelah paket diterima dan masa klaim retur selesai"
  }
  if (entry.status === "active" && entry.expiresAt) {
    return `Berlaku sampai ${formatPointsDate(entry.expiresAt)}`
  }
  return null
}

function StatCard(props: { icon: typeof Coins; tone: string; value: string; label: string; hint?: string }) {
  const Icon = props.icon
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${props.tone}`}>
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="font-mono text-base sm:text-lg font-bold text-[#01244D]">{props.value}</p>
        <p className="text-xs text-slate-500">{props.label}</p>
        {props.hint && <p className="text-[11px] text-slate-400 mt-0.5">{props.hint}</p>}
      </div>
    </div>
  )
}

/** How points are used and when they expire (values from Store Settings). */
function RedeemRules({ summary }: { summary: PointsSummary }) {
  const rules = [
    `1 poin = potongan ${formatRupiah(summary.pointValueRupiah)} saat checkout.`,
    summary.minRedeemPoints ? `Bisa dipakai mulai ${formatPoints(summary.minRedeemPoints)} poin.` : null,
    summary.maxRedeemPercent
      ? `Potongan poin paling banyak ${summary.maxRedeemPercent}% dari harga produk setelah promo; ongkir tidak dapat dibayar dengan poin.`
      : null,
    summary.expiryMonths
      ? `Poin hangus ${summary.expiryMonths} bulan setelah aktif. Kami mengingatkan lewat email 14 hari sebelumnya.`
      : null,
    "Poin dari pesanan yang dibatalkan atau dikembalikan dananya ditarik kembali; poin yang dipakai pada pesanan tersebut dikembalikan.",
  ].filter((rule): rule is string => Boolean(rule))
  return (
    <ul className="mt-3 space-y-1 text-xs sm:text-sm text-slate-600 list-disc pl-5 max-w-2xl leading-relaxed">
      {rules.map((rule) => (
        <li key={rule}>{rule}</li>
      ))}
    </ul>
  )
}

function SummaryCards({ summary }: { summary: PointsSummary }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <StatCard
        icon={Coins}
        tone="bg-amber-50 text-amber-600"
        value={`${formatPoints(summary.activeBalance)} Poin`}
        label="Poin aktif"
        hint={`Senilai ${formatRupiah(Math.max(0, summary.activeBalance) * summary.pointValueRupiah)}`}
      />
      <StatCard
        icon={Hourglass}
        tone="bg-[#EEF5FC] text-[#014EA2]"
        value={`${formatPoints(summary.pendingBalance)} Poin`}
        label="Poin tertunda"
        hint="Menunggu pesanan selesai"
      />
      <StatCard
        icon={Clock}
        tone="bg-[#FEF2F2] text-[#DD0E1A]"
        value={summary.expiringSoon ? `${formatPoints(summary.expiringSoon.points)} Poin` : "Tidak ada"}
        label="Segera kedaluwarsa"
        hint={summary.expiringSoon ? `Pada ${formatPointsDate(summary.expiringSoon.expiresAt)}` : "Dalam 30 hari ke depan"}
      />
    </div>
  )
}

/** Account tab: Poin Dispo balance, how points work, and the points history. */
export function PointsTab() {
  const { policies } = useStoreSettings()
  const label = policies.loyaltyPointsLabel
  const { summary, isLoading: summaryLoading, hasError: summaryError } = usePointsSummary()
  const history = usePointsHistory()

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs">
        <h1 className="text-xl sm:text-2xl font-bold text-[#01244D]">{label}</h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
          {summary
            ? `Setiap belanja produk ${formatRupiah(summary.earnRupiahPerPoint)} mendapat 1 poin. Ongkos kirim dan asuransi tidak dihitung.`
            : "Kumpulkan poin dari setiap belanja produk."}{" "}
          Poin menjadi aktif setelah paket diterima dan masa klaim retur selesai.
        </p>
        {summary && <RedeemRules summary={summary} />}
        {summary && !summary.pointsEnabled && (
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-xs text-[#B45309]">
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Program poin sedang dihentikan sementara. Saldo Anda tetap tersimpan.</span>
          </div>
        )}
      </div>

      {summaryLoading ? (
        <SkeletonRegion label="Memuat saldo poin">
          <StatCardsSkeleton />
        </SkeletonRegion>
      ) : summary ? (
        <SummaryCards summary={summary} />
      ) : summaryError ? (
        <p className="text-sm text-[#DD0E1A]">Saldo poin belum dapat dimuat. Coba muat ulang halaman.</p>
      ) : null}

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-[#01244D]">Riwayat Poin</h2>
        </div>

        {history.entries.length === 0 && history.isLoading ? (
          <SkeletonRegion label="Memuat riwayat poin">
            <PointsHistoryRowsSkeleton />
          </SkeletonRegion>
        ) : history.entries.length === 0 ? (
          history.hasError ? (
            <p className="p-6 text-sm text-[#DD0E1A]">Riwayat poin belum dapat dimuat.</p>
          ) : (
            <EmptyStateCard
              className="border-0 rounded-none"
              icon={<Coins className="w-6 h-6" />}
              title="Belum ada riwayat poin"
              description="Poin akan muncul di sini setelah pembayaran pesanan Anda berhasil."
            />
          )
        ) : (
          <ul className="divide-y divide-slate-100">
            {history.entries.map((entry) => {
              const meta = POINTS_STATUS_META[entry.status]
              const note = entryNote(entry)
              const isVoid = entry.status === "void"
              return (
                <li key={entry.id} className="px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] break-words">{pointsEntryTitle(entry)}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{formatPointsDate(entry.createdAt)}</p>
                    {note && <p className="text-xs text-slate-500 mt-1">{note}</p>}
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p
                      className={`font-mono text-sm font-bold tabular-nums ${
                        isVoid ? "text-slate-400 line-through" : entry.points > 0 ? "text-[#15803D]" : "text-[#DD0E1A]"
                      }`}
                    >
                      {entry.points > 0 ? "+" : ""}
                      {formatPoints(entry.points)}
                    </p>
                    <StatusBadge tone={meta.tone} size="sm">
                      {meta.label}
                    </StatusBadge>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {(history.hasMore || history.isLoading) && (
          <div className="px-5 sm:px-6 py-4 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => void history.loadMore()}
              disabled={history.isLoading}
              className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-[#014EA2] hover:bg-[#EEF5FC] disabled:opacity-60 cursor-pointer"
            >
              {history.isLoading ? "Memuat..." : "Muat lebih banyak"}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
