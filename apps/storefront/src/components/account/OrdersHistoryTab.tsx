"use client"

import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import type { CustomerOrderSummary } from "@/context/AuthContext"
import { formatRupiah } from "@/lib/data/format"
import { EmptyStateCard, StatusBadge } from "@/components/ui"

export interface OrdersHistoryTabProps {
  orders: CustomerOrderSummary[]
  onSelectOrder: (displayId: string) => void
}

export function OrdersHistoryTab({ orders, onSelectOrder }: OrdersHistoryTabProps) {
  if (orders.length === 0) {
    return (
      <EmptyStateCard
        icon={<ShoppingBag className="w-7 h-7" />}
        title="Belum Ada Riwayat Pesanan"
        description="Pesanan produk medis dan alat kesehatan Anda akan tampil di sini setelah transaksi dibuat."
        actions={
          <Link
            href="/katalog"
            className="px-5 py-2.5 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors"
          >
            Jelajahi Katalog Produk
          </Link>
        }
      />
    )
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs">
      <h2 className="text-lg font-bold text-[#01244D] mb-5">Pesanan Saya</h2>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
              <th className="py-3">Pesanan</th>
              <th className="py-3">Tanggal</th>
              <th className="py-3">Status</th>
              <th className="py-3">Pembayaran</th>
              <th className="py-3">Total</th>
              <th className="py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((ord) => (
              <tr key={ord.displayId} className="hover:bg-slate-50/60">
                <td className="py-3.5 font-mono font-bold text-[#014EA2]">
                  {ord.displayId}
                </td>
                <td className="py-3.5 text-slate-600">{ord.createdAt}</td>
                <td className="py-3.5">
                  <StatusBadge tone="neutral" size="sm">
                    {ord.statusLabel}
                  </StatusBadge>
                </td>
                <td className="py-3.5">
                  <StatusBadge
                    tone={ord.paymentStatus === "unpaid" ? "danger" : "info"}
                    size="sm"
                  >
                    {ord.paymentStatus === "unpaid" ? "MENUNGGU PEMBAYARAN" : "LUNAS"}
                  </StatusBadge>
                </td>
                <td className="py-3.5 font-mono font-bold text-slate-800">
                  {formatRupiah(ord.grossAmount)} for {ord.itemCount} item(s)
                </td>
                <td className="py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => onSelectOrder(ord.displayId)}
                    className="text-xs font-bold text-[#014EA2] hover:text-[#01244D] hover:underline cursor-pointer"
                  >
                    Lihat Pesanan
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
