"use client"

import type { GuestOrderItemSummary } from "@interdispo/shared-types"
import { MessageCircle } from "lucide-react"
import { formatRupiah } from "@/lib/data/format"
import { useCmsContact } from "@/context/CmsContactContext"
import { buildWhatsAppHref } from "@/lib/whatsapp"
import { useStoreName } from "@/context/StoreSettingsContext"

export interface TrackedItemsSummaryProps {
  displayId: string
  items: GuestOrderItemSummary[]
  subtotal: number
  discountAmount: number
  pointsDiscountAmount?: number
  shippingFee: number
  insuranceFee: number
  grossAmount: number
}

export function TrackedItemsSummary({
  displayId,
  items,
  subtotal,
  discountAmount,
  pointsDiscountAmount = 0,
  shippingFee,
  insuranceFee,
  grossAmount,
}: TrackedItemsSummaryProps) {
  const contact = useCmsContact()
  const storeName = useStoreName()
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
      <h2 className="text-base font-bold text-[#01244D] mb-4">
        Rincian Produk Medis ({items.length} Item)
      </h2>
      <ul className="divide-y divide-slate-200">
        {items.map((item) => (
          <li
            key={`${item.sku}-${item.title}`}
            className="py-3 flex items-center justify-between gap-4 text-sm"
          >
            <div className="min-w-0">
              <p className="font-semibold text-[#01244D]">
                {item.title}
                {item.variant_title ? ` (${item.variant_title})` : ""}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                SKU: {item.sku} • Qty: {item.quantity}
              </p>
            </div>
            <span className="font-mono tabular-nums font-bold text-[#01244D] shrink-0">
              {formatRupiah(item.subtotal)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-4 pt-4 border-t border-slate-200 space-y-1.5 text-xs sm:text-sm">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal Produk</span>
          <span className="font-mono tabular-nums">{formatRupiah(subtotal)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Ongkos Kirim</span>
          <span className="font-mono tabular-nums">
            {shippingFee === 0 ? "GRATIS" : formatRupiah(shippingFee)}
          </span>
        </div>
        {insuranceFee > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>Asuransi Pengiriman</span>
            <span className="font-mono tabular-nums">{formatRupiah(insuranceFee)}</span>
          </div>
        )}
        {discountAmount > 0 && (
          <div className="flex justify-between text-[#048987] font-semibold">
            <span>Diskon Promo</span>
            <span className="font-mono tabular-nums">-{formatRupiah(discountAmount)}</span>
          </div>
        )}
        {pointsDiscountAmount > 0 && (
          <div className="flex justify-between text-[#048987] font-semibold">
            <span>Potongan Poin</span>
            <span className="font-mono tabular-nums">-{formatRupiah(pointsDiscountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-[#01244D]">
          <span>Total Pembayaran</span>
          <span className="font-mono tabular-nums text-[#014EA2]">
            {formatRupiah(grossAmount)}
          </span>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-600">
          Butuh bantuan terkait pengiriman atau kendala paket?
        </p>
        <a
          href={buildWhatsAppHref(
            contact.whatsappNumber,
            `Halo ${storeName} CS, saya ingin menanyakan status pesanan ${displayId}.`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs sm:text-sm font-bold hover:bg-[#15803D] transition-colors"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>Hubungi CS WhatsApp</span>
        </a>
      </div>
    </div>
  )
}
