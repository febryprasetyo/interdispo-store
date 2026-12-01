"use client"

import Link from "next/link"
import { ArrowRight, Check, CheckCircle2, Clock, Copy, CreditCard } from "lucide-react"
import { formatRupiah } from "@/lib/data/format"
import type { TrackedOrderResponse } from "@/lib/api/types"
import { StatusBadge } from "@/components/ui"

export interface OrderStatusCardProps {
  order: TrackedOrderResponse
  copiedWaybill: boolean
  onCopyWaybill: (waybill: string) => void
}

export function OrderStatusCard({
  order,
  copiedWaybill,
  onCopyWaybill,
}: OrderStatusCardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Nomor Pesanan
          </p>
          <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-[#01244D] mt-0.5">
            {order.displayId}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Penerima:{" "}
            <strong className="text-slate-900">{order.customerName}</strong>
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2">
          <StatusBadge
            tone={order.statusTone}
            size="md"
            icon={
              order.statusTone === "warning" ? (
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              )
            }
          >
            {order.statusLabel}
          </StatusBadge>
          <p className="text-sm font-bold font-mono tabular-nums text-[#01244D]">
            Total: {formatRupiah(order.grossAmount)}
          </p>
        </div>
      </div>

      {order.isUnpaid && order.paymentUrl && (
        <div className="mt-5 p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CreditCard
              className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold text-[#01244D]">
                Pesanan Menunggu Pembayaran
              </p>
              <p className="text-xs text-slate-700 mt-0.5">
                Stok produk Anda sudah diamankan. Lanjutkan ke halaman
                pembayaran untuk memilih metode atau melihat kode VA / QRIS.
              </p>
            </div>
          </div>
          <Link
            href={order.paymentUrl}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#014EA2] text-white text-sm font-bold hover:bg-[#01244D] transition-colors shrink-0"
          >
            <span>Lanjutkan Pembayaran</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
            Kurir &amp; Nomor Resi Pengiriman
          </p>
          <p className="text-sm font-bold text-[#01244D]">
            {order.courierName} — {order.serviceName}
          </p>
          {order.waybillId ? (
            <div className="mt-2 flex items-center gap-2">
              <span className="font-mono tabular-nums text-xs font-bold px-2.5 py-1 rounded bg-white border border-slate-300 text-[#014EA2]">
                {order.waybillId}
              </span>
              <button
                type="button"
                onClick={() => onCopyWaybill(order.waybillId!)}
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-[#EEF5FC] hover:text-[#014EA2] cursor-pointer"
              >
                {copiedWaybill ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Resi</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 mt-1">
              Nomor resi otomatis terbit setelah pembayaran terverifikasi.
            </p>
          )}
        </div>

        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
            Alamat Pengiriman
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            {order.shippingAddress}
          </p>
        </div>
      </div>
    </div>
  )
}
