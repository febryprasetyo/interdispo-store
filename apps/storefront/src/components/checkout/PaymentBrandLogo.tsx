"use client"

import type { PaymentChannel } from "@/lib/data/types"

export interface PaymentBrandLogoProps {
  channel: PaymentChannel | string
  shortBadge?: string
  /** Logo kanal dari CMS Pengaturan Pembayaran (Garage). */
  logoUrl?: string
  size?: "sm" | "md"
}

/**
 * Logo kanal pembayaran dari CMS di dalam kotak putih bergaris; tanpa logo → teks shortBadge.
 */
export function PaymentBrandLogo({
  channel,
  shortBadge,
  logoUrl,
  size = "md",
}: PaymentBrandLogoProps) {
  const label = shortBadge ?? String(channel).toUpperCase()
  const boxClass =
    size === "sm"
      ? "h-8 w-16 rounded-md border border-slate-200 bg-white p-1.5"
      : "h-9 w-20 rounded-lg border border-slate-200 bg-white p-1.5"

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${boxClass}`}
    >
      {logoUrl ? (
        <img src={logoUrl} alt={label} className="h-full w-full object-contain" />
      ) : (
        <span className="text-[10px] font-bold text-[#01244D]">{label}</span>
      )}
    </span>
  )
}
