"use client"

import type { PaymentChannel } from "@/lib/data/types"

export interface PaymentBrandLogoProps {
  channel: PaymentChannel | string
  shortBadge?: string
  size?: "sm" | "md"
}

const CHANNEL_LOGO_MAP: Record<string, { src: string; alt: string }> = {
  qris: { src: "/images/payment/qris.svg", alt: "QRIS" },
  gopay: { src: "/images/payment/gopay.svg", alt: "GoPay" },
  shopeepay: { src: "/images/payment/shopeepay.svg", alt: "ShopeePay" },
  va_bca: { src: "/images/payment/bca.svg", alt: "BCA" },
  va_mandiri: { src: "/images/payment/mandiri.svg", alt: "Mandiri" },
  va_bni: { src: "/images/payment/bni.svg", alt: "BNI" },
  va_bri: { src: "/images/payment/bri.svg", alt: "BRI" },
  va_permata: { src: "/images/payment/permata.svg", alt: "Permata" },
  va_cimb: { src: "/images/payment/cimb-niaga.svg", alt: "CIMB Niaga" },
  va_bsi: { src: "/images/payment/bsi.svg", alt: "BSI" },
  va_danamon: { src: "/images/payment/danamon.svg", alt: "Danamon" },
  va_seabank: { src: "/images/payment/seabank.svg", alt: "SeaBank" },
  va_saqu: { src: "/images/payment/bank-saqu.svg", alt: "Bank Saqu" },
  va_other: { src: "/images/payment/other.svg", alt: "Bank Lainnya" },
}

/**
 * Renders the official SVG asset from /images/payment/* inside a clean white bordered box.
 */
export function PaymentBrandLogo({
  channel,
  shortBadge,
  size = "md",
}: PaymentBrandLogoProps) {
  const asset = CHANNEL_LOGO_MAP[channel]
  const boxClass =
    size === "sm"
      ? "h-8 w-16 rounded-md border border-slate-200 bg-white p-1.5"
      : "h-9 w-20 rounded-lg border border-slate-200 bg-white p-1.5"

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${boxClass}`}
    >
      {asset ? (
        <img
          src={asset.src}
          alt={asset.alt}
          className="h-full w-full object-contain"
        />
      ) : (
        <span className="text-[10px] font-bold text-[#01244D]">
          {shortBadge ?? channel.toUpperCase()}
        </span>
      )}
    </span>
  )
}
