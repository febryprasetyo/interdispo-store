"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import type { Product } from "@/lib/api/types"
import { ProductCard } from "@/components/product/ProductCard"

function getSecondsUntilMidnight(): number {
  const now = new Date()
  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000))
}

function formatCountdown(totalSeconds: number): { hrs: string; mins: string; secs: string } {
  const hrs = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  return {
    hrs: String(hrs).padStart(2, "0"),
    mins: String(mins).padStart(2, "0"),
    secs: String(secs).padStart(2, "0"),
  }
}

export interface BestDealsProps {
  deals: Product[]
}

export function BestDeals({ deals }: BestDealsProps) {
  const visibleDeals = deals.slice(0, 5)
  const [secondsLeft, setSecondsLeft] = useState<number>(16699)

  useEffect(() => {
    setSecondsLeft(getSecondsUntilMidnight())
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : getSecondsUntilMidnight()))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const { hrs, mins, secs } = formatCountdown(secondsLeft)

  if (visibleDeals.length === 0) return null

  return (
    <section
      aria-labelledby="best-deals-heading"
      className="rounded-2xl bg-[#EEF5FC] border border-[#D4E4F7] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="px-3 py-1 rounded-full bg-[#DD0E1A] text-white text-[11px] font-bold">
            ⚡ BEST DEALS
          </span>
          <h2 id="best-deals-heading" className="text-lg font-bold text-[#01244D]">
            Penawaran Spesial Minggu Ini
          </h2>
          <div
            aria-live="off"
            aria-label={`Berakhir dalam ${hrs} jam ${mins} menit ${secs} detik`}
            className="flex items-center gap-1 text-xs font-mono font-bold tabular-nums"
          >
            <span className="px-1.5 py-0.5 rounded bg-[#DD0E1A] text-white">{hrs}</span>
            <span className="text-[#DD0E1A]">:</span>
            <span className="px-1.5 py-0.5 rounded bg-[#DD0E1A] text-white">{mins}</span>
            <span className="text-[#DD0E1A]">:</span>
            <span className="px-1.5 py-0.5 rounded bg-[#DD0E1A] text-white">{secs}</span>
          </div>
        </div>

        <Link
          href="/katalog?sort=discount"
          className="text-xs font-semibold text-[#014EA2] hover:text-[#01244D] transition-colors"
        >
          Lihat Semua →
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-4">
        {visibleDeals.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
