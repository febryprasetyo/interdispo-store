"use client"

import { MessageCircle } from "lucide-react"
import { formatRupiah } from "@/lib/data/format"
import type { TrackedOrderItem } from "@/lib/api/types"

export interface TrackedItemsSummaryProps {
  displayId: string
  items: TrackedOrderItem[]
}

export function TrackedItemsSummary({
  displayId,
  items,
}: TrackedItemsSummaryProps) {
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
              <p className="font-semibold text-[#01244D]">{item.title}</p>
              <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                SKU: {item.sku} • Qty: {item.qty}
              </p>
            </div>
            <span className="font-mono tabular-nums font-bold text-[#01244D] shrink-0">
              {formatRupiah(item.subtotal)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-600">
          Butuh bantuan terkait pengiriman atau kendala paket?
        </p>
        <a
          href={`https://wa.me/6281120004700?text=${encodeURIComponent(
            `Halo Interdispo CS, saya ingin menanyakan status pesanan ${displayId}.`
          )}`}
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
