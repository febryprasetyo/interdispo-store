"use client"

import { ShoppingBag, Package, Coins } from "lucide-react"
import type { CustomerOrderSummary, UserProfile } from "@/context/AuthContext"
import { formatRupiah } from "@/lib/data/format"
import { StatusBadge } from "@/components/ui"
import { useStoreSettings } from "@/context/StoreSettingsContext"

export interface AccountDashboardTabProps {
  user: UserProfile
  orders: CustomerOrderSummary[]
  onViewAllOrders: () => void
  onSelectOrder: (displayId: string) => void
}

export function AccountDashboardTab({
  user,
  orders,
  onViewAllOrders,
  onSelectOrder,
}: AccountDashboardTabProps) {
  const { policies } = useStoreSettings()
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs">
        <h1 className="text-xl sm:text-2xl font-bold text-[#01244D]">
          Halo {user.name}!
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
          Dari dashboard ini, Anda bisa melihat riwayat pesanan, mengelola alamat pengiriman, serta mengubah kata sandi dan detail akun.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#EEF5FC] text-[#014EA2] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <p className="font-mono text-base sm:text-lg font-bold text-[#01244D]">
              {formatRupiah(user.totalSpend)}
            </p>
            <p className="text-xs text-slate-500">Total Belanja</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#F0FBFB] text-[#048987] flex items-center justify-center shrink-0">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="font-mono text-base sm:text-lg font-bold text-[#01244D]">
              {orders.length} Transaksi
            </p>
            <p className="text-xs text-slate-500">Total Pesanan</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <p className="font-mono text-base sm:text-lg font-bold text-[#01244D]">
              {user.points} Points
            </p>
            <p className="text-xs text-slate-500">Total {policies.loyaltyPointsLabel}</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#01244D]">Pesanan Terbaru</h3>
          <button
            type="button"
            onClick={onViewAllOrders}
            className="text-xs font-bold text-[#014EA2] hover:underline cursor-pointer"
          >
            Lihat Semua &rarr;
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {orders.slice(0, 2).map((ord) => (
            <div
              key={ord.displayId}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#014EA2]">
                    {ord.displayId}
                  </span>
                  <StatusBadge tone="neutral" size="sm">
                    {ord.statusLabel}
                  </StatusBadge>
                </div>
                <p className="text-xs text-slate-500 mt-1">{ord.createdAt}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-bold text-slate-900">
                  {formatRupiah(ord.grossAmount)}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectOrder(ord.displayId)}
                  className="text-xs font-bold text-[#014EA2] hover:underline cursor-pointer"
                >
                  Lihat Detail
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
