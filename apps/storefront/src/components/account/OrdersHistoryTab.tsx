"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import type { CustomerOrderSummary } from "@/context/AuthContext"
import { formatRupiah } from "@/lib/data/format"
import { EmptyStateCard, StatusBadge, type StatusTone } from "@/components/ui"

export interface OrdersHistoryTabProps {
  orders: CustomerOrderSummary[]
  onSelectOrder: (displayId: string) => void
}

type OrderFilterKey = "all" | "unpaid" | "processing" | "delivered" | "cancelled"

const FILTER_OPTIONS: { key: OrderFilterKey; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "unpaid", label: "Menunggu Pembayaran" },
  { key: "processing", label: "Diproses" },
  { key: "delivered", label: "Selesai / Terkirim" },
  { key: "cancelled", label: "Dibatalkan" },
]

const PAYMENT_BADGE_MAP: Record<
  CustomerOrderSummary["paymentStatus"],
  { tone: StatusTone; label: string }
> = {
  unpaid: { tone: "danger", label: "MENUNGGU PEMBAYARAN" },
  processing: { tone: "warning", label: "VERIFIKASI PEMBAYARAN" },
  paid: { tone: "success", label: "LUNAS" },
  cancelled: { tone: "neutral", label: "DIBATALKAN" },
}

function matchesOrderFilter(ord: CustomerOrderSummary, filter: OrderFilterKey): boolean {
  if (filter === "all") return true
  const ship = (ord.shippingStatus || "").toLowerCase()
  if (filter === "unpaid") return ord.paymentStatus === "unpaid"
  if (filter === "cancelled") {
    return ord.paymentStatus === "cancelled" || ship === "cancelled" || ship === "returned"
  }
  if (filter === "delivered") {
    return ord.paymentStatus === "paid" && ship === "delivered"
  }
  return (
    ord.paymentStatus === "processing" ||
    (ord.paymentStatus === "paid" &&
      ship !== "delivered" &&
      ship !== "cancelled" &&
      ship !== "returned")
  )
}

export function OrdersHistoryTab({ orders, onSelectOrder }: OrdersHistoryTabProps) {
  const [activeFilter, setActiveFilter] = useState<OrderFilterKey>("all")

  const countsByFilter = useMemo(() => {
    const counts: Record<OrderFilterKey, number> = {
      all: orders.length,
      unpaid: 0,
      processing: 0,
      delivered: 0,
      cancelled: 0,
    }
    for (const ord of orders) {
      if (matchesOrderFilter(ord, "unpaid")) counts.unpaid += 1
      if (matchesOrderFilter(ord, "processing")) counts.processing += 1
      if (matchesOrderFilter(ord, "delivered")) counts.delivered += 1
      if (matchesOrderFilter(ord, "cancelled")) counts.cancelled += 1
    }
    return counts
  }, [orders])

  const filteredOrders = useMemo(
    () => orders.filter((ord) => matchesOrderFilter(ord, activeFilter)),
    [orders, activeFilter]
  )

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
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#01244D]">Pesanan Saya</h2>
        <div className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const isSelected = activeFilter === opt.key
            const count = countsByFilter[opt.key]
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setActiveFilter(opt.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#014EA2] text-white border-[#014EA2]"
                    : "bg-[#F8FAFC] text-slate-600 border-slate-200 hover:border-[#014EA2]/50 hover:text-[#014EA2]"
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`font-mono text-[11px] ${
                    isSelected ? "text-white/90" : "text-slate-400"
                  }`}
                >
                  ({count})
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-[#F8FAFC]">
          <p className="text-xs font-semibold text-slate-600">
            Tidak ada pesanan dengan status tersebut.
          </p>
          <button
            type="button"
            onClick={() => setActiveFilter("all")}
            className="mt-3 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#014EA2] hover:bg-[#EEF5FC] transition-colors cursor-pointer"
          >
            Tampilkan Semua Pesanan
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 pr-3">Pesanan</th>
                <th className="py-3 pr-3">Tanggal</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 pr-3">Pembayaran</th>
                <th className="py-3 pr-3">Total</th>
                <th className="py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((ord) => {
                const payBadge = PAYMENT_BADGE_MAP[ord.paymentStatus]
                return (
                  <tr key={ord.displayId} className="hover:bg-slate-50/60">
                    <td className="py-3.5 pr-3 font-mono font-bold text-[#014EA2]">
                      {ord.displayId}
                    </td>
                    <td className="py-3.5 pr-3 text-slate-600">{ord.createdAt}</td>
                    <td className="py-3.5 pr-3">
                      <StatusBadge tone="neutral" size="sm">
                        {ord.statusLabel}
                      </StatusBadge>
                    </td>
                    <td className="py-3.5 pr-3">
                      <StatusBadge tone={payBadge.tone} size="sm">
                        {payBadge.label}
                      </StatusBadge>
                    </td>
                    <td className="py-3.5 pr-3 font-mono font-bold text-slate-800">
                      {formatRupiah(ord.grossAmount)}{" "}
                      <span className="font-sans font-normal text-slate-500">
                        ({ord.itemCount} produk)
                      </span>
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
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
