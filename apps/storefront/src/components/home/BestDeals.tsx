"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Zap } from "lucide-react"
import type { BestDealsConfig, Product } from "@/lib/api/types"
import { ProductCard } from "@/components/product/ProductCard"
import { isSafeHref } from "@/lib/cms/icon-map"

const DEFAULT_CONFIG: BestDealsConfig = {
  enabled: true,
  badgeLabel: "PROMO SPESIAL",
  heading: "Penawaran Spesial Minggu Ini",
  ctaLabel: "Lihat Semua →",
  ctaHref: "/katalog?sort=discount",
  selectionMode: "auto_discount",
  productIds: [],
  maxItems: 5,
  countdownMode: "daily_midnight",
  countdownEndAt: null,
  expiredBehavior: "hide_timer",
}

/** Seconds left until the countdown target, or null when no timer should be shown. */
function getSecondsLeft(config: BestDealsConfig): number | null {
  const now = Date.now()
  if (config.countdownMode === "hidden") return null
  if (config.countdownMode === "fixed_deadline") {
    const end = config.countdownEndAt ? Date.parse(config.countdownEndAt) : NaN
    return Number.isFinite(end) ? Math.max(0, Math.floor((end - now) / 1000)) : null
  }
  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  return Math.max(0, Math.floor((end.getTime() - now) / 1000))
}

function formatCountdown(totalSeconds: number) {
  const pad = (n: number) => String(n).padStart(2, "0")
  return {
    hrs: pad(Math.floor(totalSeconds / 3600)),
    mins: pad(Math.floor((totalSeconds % 3600) / 60)),
    secs: pad(totalSeconds % 60),
  }
}

export interface BestDealsProps {
  deals: Product[]
  config?: BestDealsConfig
}

export function BestDeals({ deals, config = DEFAULT_CONFIG }: BestDealsProps) {
  const visibleDeals = deals.slice(0, Math.min(Math.max(config.maxItems, 1), 5))
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)

  useEffect(() => {
    setSecondsLeft(getSecondsLeft(config))
    if (config.countdownMode === "hidden") return
    const interval = setInterval(() => setSecondsLeft(getSecondsLeft(config)), 1000)
    return () => clearInterval(interval)
  }, [config])

  const expired = config.countdownMode === "fixed_deadline" && secondsLeft === 0
  if (!config.enabled || visibleDeals.length === 0) return null
  if (expired && config.expiredBehavior === "hide_section") return null

  const showTimer = secondsLeft !== null && !expired
  const { hrs, mins, secs } = formatCountdown(secondsLeft ?? 0)

  return (
    <section
      aria-labelledby="best-deals-heading"
      className="rounded-2xl bg-[#EEF5FC] border border-[#D4E4F7] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {config.badgeLabel ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#DD0E1A] text-white text-[11px] font-bold">
              <Zap className="w-3 h-3 fill-current" aria-hidden="true" />
              {config.badgeLabel}
            </span>
          ) : null}
          <h2 id="best-deals-heading" className="text-lg font-bold text-[#01244D]">
            {config.heading}
          </h2>
          {showTimer ? (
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
          ) : null}
        </div>

        {config.ctaLabel && isSafeHref(config.ctaHref) ? (
          <Link href={config.ctaHref} className="text-xs font-semibold text-[#014EA2] hover:text-[#01244D] transition-colors">
            {config.ctaLabel}
          </Link>
        ) : null}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-4">
        {visibleDeals.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
