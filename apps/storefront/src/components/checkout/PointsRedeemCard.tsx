"use client"

import Link from "next/link"
import { Coins } from "lucide-react"
import { Skeleton, SkeletonRegion } from "@/components/ui"
import { ToggleRow } from "./PointsToggle"
import { formatRupiah } from "@/lib/data/format"
import type { PointsRedeemState } from "./usePointsRedeem"

export interface PointsRedeemCardProps {
  isLoggedIn: boolean
  label: string
  redeem: PointsRedeemState
}

/** Checkout card to spend Poin Dispo (signed-in customers) or an invitation to sign in. */
export function PointsRedeemCard({ isLoggedIn, label, redeem }: PointsRedeemCardProps) {
  const { quote, isLoading } = redeem

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-2">
        <Coins className="h-4 w-4 text-amber-600" aria-hidden="true" />
        <h2 className="text-sm font-bold text-[#01244D]">Pakai {label}</h2>
      </div>

      {!isLoggedIn ? (
        <p className="text-xs text-slate-600">
          <Link href="/masuk?redirect=/checkout" className="font-semibold text-[#014EA2] hover:underline">
            Masuk
          </Link>{" "}
          untuk memakai poin dan mengumpulkan poin dari pesanan ini.
        </p>
      ) : isLoading && !quote ? (
        <SkeletonRegion label="Menghitung poin" className="flex min-h-[44px] items-center justify-between gap-3">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-52 max-w-full" tone="soft" />
          </div>
          <Skeleton className="h-6 w-11 rounded-full" />
        </SkeletonRegion>
      ) : !quote ? (
        <p className="text-xs text-slate-500">Poin belum dapat dimuat saat ini.</p>
      ) : quote.usablePoints > 0 ? (
        <ToggleRow
          checked={redeem.isOn}
          onChange={redeem.setIsOn}
          title={`Pakai ${quote.usablePoints.toLocaleString("id-ID")} poin`}
          subtitle={`Hemat ${formatRupiah(quote.discountAmount)} · saldo ${quote.activeBalance.toLocaleString("id-ID")} poin`}
        />
      ) : (
        <p className="text-xs text-slate-600">
          {quote.reasonIfZero === "disabled"
            ? "Penukaran poin sedang tidak tersedia."
            : quote.reasonIfZero === "negative_balance"
              ? "Saldo poin Anda sedang minus akibat pengembalian dana, jadi belum dapat dipakai."
              : `Saldo ${quote.activeBalance.toLocaleString("id-ID")} poin. Minimal pemakaian ${quote.minRedeemPoints} poin, maksimal ${quote.maxRedeemPercent}% dari harga produk.`}
        </p>
      )}
    </div>
  )
}
