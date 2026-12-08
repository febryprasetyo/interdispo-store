"use client"

import { MapPin, Package, RotateCcw, ShieldCheck, Truck } from "lucide-react"
import { formatRupiah } from "@/lib/data/format"

export interface PaymentOrderSidebarItem {
  sku: string
  title: string
  variantLabel?: string
  quantity: number
  totalPrice: number
}

export interface PaymentOrderSidebarProps {
  items: PaymentOrderSidebarItem[]
  subtotal: number
  discountAmount: number
  pointsDiscountAmount?: number
  shippingFee: number
  insuranceFee: number
  grossAmount: number
  courierName: string
  serviceName: string
  customerName: string
  customerPhone: string
  customerEmail: string
  shippingSummary: string
  showCancelRestore: boolean
  isCancelling?: boolean
  onCancelAndRestore: () => void
}

export function PaymentOrderSidebar({
  items,
  subtotal,
  discountAmount,
  pointsDiscountAmount = 0,
  shippingFee,
  insuranceFee,
  grossAmount,
  courierName,
  serviceName,
  customerName,
  customerPhone,
  customerEmail,
  shippingSummary,
  showCancelRestore,
  isCancelling = false,
  onCancelAndRestore,
}: PaymentOrderSidebarProps) {
  return (
    <aside className="space-y-5 lg:col-span-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 border-b border-slate-200 pb-3 text-base font-bold text-[#01244D]">
          <Package className="h-4 w-4 text-[#014EA2]" />
          Detail Pesanan
        </h2>

        <ul className="divide-y divide-slate-100 py-3">
          {items.map((item) => (
            <li
              key={item.sku}
              className="flex items-start justify-between gap-3 py-2 first:pt-0 text-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#01244D] line-clamp-1">
                  {item.title}
                </p>
                <p className="text-xs text-slate-500">
                  {item.quantity}x{" "}
                  {item.variantLabel ? `• ${item.variantLabel}` : ""}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-slate-800">
                {formatRupiah(item.totalPrice)}
              </span>
            </li>
          ))}
        </ul>

        <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs sm:text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {formatRupiah(subtotal)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>
              Ongkir ({courierName} {serviceName})
            </span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {shippingFee === 0 ? "GRATIS" : formatRupiah(shippingFee)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Asuransi Pengiriman</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {formatRupiah(insuranceFee)}
            </span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-[#048987] font-semibold">
              <span>Diskon Promo</span>
              <span className="font-mono font-bold tabular-nums">
                -{formatRupiah(discountAmount)}
              </span>
            </div>
          )}
          {pointsDiscountAmount > 0 && (
            <div className="flex justify-between text-[#048987] font-semibold">
              <span>Potongan Poin</span>
              <span className="font-mono font-bold tabular-nums">
                -{formatRupiah(pointsDiscountAmount)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-[#01244D]">
            <span>Total Tagihan</span>
            <span className="font-mono text-base font-extrabold tabular-nums text-[#014EA2]">
              {formatRupiah(grossAmount)}
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-2 rounded-xl bg-[#F8FAFC] p-3.5 text-xs text-slate-600">
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#014EA2]" />
            <span>
              <strong className="text-[#01244D]">{customerName}</strong> (
              {customerPhone}) — {shippingSummary}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Truck className="h-3.5 w-3.5 shrink-0 text-[#048987]" />
            <span>
              Kurir: {courierName} {serviceName}
            </span>
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#014EA2]/20 bg-[#EEF5FC] p-5 space-y-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#014EA2]" />
          <div className="text-xs sm:text-sm text-[#01244D]">
            <p className="font-bold">Aman Jika Tab Tertutup (Guest Recovery)</p>
            <p className="mt-1 text-slate-700 leading-relaxed">
              Link pembayaran resmi telah dikirim ke{" "}
              <span className="font-semibold">{customerEmail}</span> &amp;
              WhatsApp Anda. Anda bisa membuka ulang halaman ini kapan saja
              selama batas waktu berlaku.
            </p>
          </div>
        </div>

        {showCancelRestore && (
          <div className="border-t border-[#014EA2]/15 pt-3 space-y-2">
            <p className="text-xs font-medium text-slate-600">
              Salah alamat atau ingin mengubah isi keranjang?
            </p>
            <button
              type="button"
              onClick={onCancelAndRestore}
              disabled={isCancelling}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DD0E1A]/40 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#DD0E1A] hover:bg-red-50 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RotateCcw className="h-4 w-4" />
              {isCancelling ? "Membatalkan..." : "Batalkan & Kembalikan Cart"}
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
