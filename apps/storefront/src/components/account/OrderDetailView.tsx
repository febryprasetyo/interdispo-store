"use client"

import { useState } from "react"
import Link from "next/link"
import { RotateCcw } from "lucide-react"
import type { CustomerOrderSummary } from "@/context/AuthContext"
import { formatRupiah } from "@/lib/data/format"
import { ReturnClaimModal } from "@/components/tracking/ReturnClaimModal"
import { useStoreSettings } from "@/context/StoreSettingsContext"

export interface OrderDetailViewProps {
  order: CustomerOrderSummary
  onBack: () => void
}

export function OrderDetailView({ order, onBack }: OrderDetailViewProps) {
  const { policies } = useStoreSettings()
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false)

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-[#01244D]">
            Pesanan: {order.displayId}
          </h2>
          <p className="text-xs font-semibold mt-0.5 text-amber-600">
            ({order.statusLabel})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {order.paymentStatus === "unpaid" && (
            <Link
              href={`/checkout/payment/${order.displayId}`}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors"
            >
              Bayar Sekarang
            </Link>
          )}
          {order.returnEligible && (
            <button
              type="button"
              onClick={() => setIsReturnModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#048987] hover:bg-[#03706e] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ajukan Komplain / Retur</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
              <th className="py-2.5">Produk</th>
              <th className="py-2.5">Harga</th>
              <th className="py-2.5 text-center">Jumlah</th>
              <th className="py-2.5 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((item, idx) => (
              <tr key={`${item.sku}-${idx}`} className="hover:bg-slate-50/50">
                <td className="py-3 pr-4 font-semibold text-[#01244D]">
                  {item.title}
                  <div className="text-[11px] font-normal text-slate-500">
                    SKU: {item.sku} {item.variant ? `| Varian: ${item.variant}` : ""}
                  </div>
                </td>
                <td className="py-3 font-mono text-slate-700">
                  {formatRupiah(item.price)}
                </td>
                <td className="py-3 text-center font-mono font-bold text-slate-800">
                  {item.quantity}
                </td>
                <td className="py-3 text-right font-mono font-bold text-[#014EA2]">
                  {formatRupiah(item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 sm:p-5 space-y-2 text-xs max-w-sm ml-auto">
        <div className="flex justify-between text-slate-600">
          <span>Total Harga Produk</span>
          <span className="font-mono">{formatRupiah(order.subtotal)}</span>
        </div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>Diskon Promo</span>
            <span className="font-mono text-emerald-600">
              -{formatRupiah(order.discountAmount)}
            </span>
          </div>
        )}
        <div className="flex justify-between text-slate-600">
          <span>Ongkos Kirim ({order.courierName})</span>
          <span className="font-mono">{formatRupiah(order.shippingFee)}</span>
        </div>
        {order.insuranceFee > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>Asuransi Pengiriman</span>
            <span className="font-mono">{formatRupiah(order.insuranceFee)}</span>
          </div>
        )}
        <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-[#01244D]">
          <span>Total Belanja</span>
          <span className="font-mono text-[#014EA2]">{formatRupiah(order.grossAmount)}</span>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-bold text-[#01244D] mb-4">Status Pesanan</h3>
        <div className="relative pl-6 border-l-2 border-[#014EA2] space-y-4">
          <div className="relative">
            <div className="absolute -left-[31px] top-0.5 w-3.5 h-3.5 rounded-full bg-[#014EA2] border-2 border-white ring-2 ring-[#014EA2]/30" />
            <p className="text-xs font-bold text-[#01244D]">PESANAN DIBUAT</p>
            <p className="text-[11px] text-slate-500 font-mono">{order.createdAt}</p>
          </div>
          {order.paymentStatus !== "unpaid" && (
            <div className="relative">
              <div className="absolute -left-[31px] top-0.5 w-3.5 h-3.5 rounded-full bg-[#048987] border-2 border-white ring-2 ring-[#048987]/30" />
              <p className="text-xs font-bold text-[#048987]">PEMBAYARAN TERVERIFIKASI</p>
              <p className="text-[11px] text-slate-500">{policies.orderPaidStatusNote}</p>
            </div>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-bold text-[#01244D] mb-3">Informasi Pengiriman</h3>
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 text-xs space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
            <span className="text-slate-500 font-medium">Kurir Ekspedisi:</span>
            <span className="sm:col-span-2 font-bold text-slate-800">
              {order.courierName} ({order.serviceName})
            </span>
          </div>
          {order.waybillId && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
              <span className="text-slate-500 font-medium">Nomor Resi:</span>
              <span className="sm:col-span-2 font-mono font-bold text-[#014EA2]">
                {order.waybillId}
              </span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
            <span className="text-slate-500 font-medium">Alamat Tujuan:</span>
            <span className="sm:col-span-2 text-slate-800">
              {order.shippingAddress}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="px-5 py-2.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
      >
        Kembali ke Daftar Pesanan
      </button>

      <ReturnClaimModal
        open={isReturnModalOpen}
        onClose={() => setIsReturnModalOpen(false)}
        displayId={order.displayId}
        items={order.items.map((item) => ({
          sku: item.sku,
          title: item.title,
          quantity: item.quantity,
        }))}
      />
    </div>
  )
}
