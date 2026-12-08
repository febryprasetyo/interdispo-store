"use client"

import Link from "next/link"
import {
  ShoppingBag,
  Package,
  Coins,
  RotateCcw,
  MapPin,
  User,
  KeyRound,
  ArrowRight,
} from "lucide-react"
import type { CustomerOrderSummary, UserProfile } from "@/context/AuthContext"
import { formatRupiah } from "@/lib/data/format"
import { EmptyStateCard, StatusBadge } from "@/components/ui"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import type { AccountTab } from "./types"
import { usePointsSummary } from "./points/usePointsSummary"

export interface AccountDashboardTabProps {
  user: UserProfile
  orders: CustomerOrderSummary[]
  onViewAllOrders: () => void
  onSelectOrder: (displayId: string) => void
  onSelectTab: (tab: AccountTab) => void
}

const SHORTCUT_ITEMS: {
  tab: AccountTab
  title: string
  subtitle: string
  icon: typeof ShoppingBag
}[] = [
  {
    tab: "pesanan",
    title: "Riwayat Pesanan",
    subtitle: "Pantau status pembayaran & pengiriman",
    icon: ShoppingBag,
  },
  {
    tab: "retur",
    title: "Retur & Komplain",
    subtitle: "Ajukan klaim dan cek status tinjauan",
    icon: RotateCcw,
  },
  {
    tab: "alamat",
    title: "Daftar Alamat",
    subtitle: "Kelola alamat klinik atau rumah",
    icon: MapPin,
  },
  {
    tab: "profil",
    title: "Profil & Sandi",
    subtitle: "Perbarui email, nomor WA, dan akun",
    icon: User,
  },
]

export function AccountDashboardTab({
  user,
  orders,
  onViewAllOrders,
  onSelectOrder,
  onSelectTab,
}: AccountDashboardTabProps) {
  const { policies } = useStoreSettings()
  const { summary: pointsSummary } = usePointsSummary()
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs">
        <h1 className="text-xl sm:text-2xl font-bold text-[#01244D]">
          Halo {user.name}!
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
          Dari dashboard ini, Anda bisa melihat riwayat pesanan, mengajukan retur, mengelola alamat pengiriman, serta mengubah kata sandi dan detail akun.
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

        <button
          type="button"
          onClick={() => onSelectTab("poin")}
          className="bg-white border border-slate-200 hover:border-[#014EA2] rounded-xl p-5 shadow-xs flex items-center gap-4 text-left transition-colors cursor-pointer"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <p className="font-mono text-base sm:text-lg font-bold text-[#01244D]">
              {pointsSummary ? `${pointsSummary.activeBalance.toLocaleString("id-ID")} Poin` : "-"}
            </p>
            <p className="text-xs text-slate-500">
              {policies.loyaltyPointsLabel} aktif
              {pointsSummary && pointsSummary.pendingBalance > 0
                ? ` · +${pointsSummary.pendingBalance.toLocaleString("id-ID")} tertunda`
                : ""}
            </p>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {SHORTCUT_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onSelectTab(item.tab)}
              className="text-left bg-white border border-slate-200 hover:border-[#014EA2] hover:bg-[#EEF5FC]/40 rounded-xl p-4 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-lg bg-[#EEF5FC] text-[#014EA2] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#014EA2] transition-colors" />
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#01244D]">{item.title}</p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.subtitle}</p>
            </button>
          )
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#01244D]">Pesanan Terbaru</h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectTab("password")}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#014EA2] cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Ubah Sandi</span>
            </button>
            {orders.length > 0 && (
              <button
                type="button"
                onClick={onViewAllOrders}
                className="text-xs font-bold text-[#014EA2] hover:underline cursor-pointer"
              >
                Lihat Semua &rarr;
              </button>
            )}
          </div>
        </div>

        {orders.length === 0 ? (
          <EmptyStateCard
            icon={<ShoppingBag className="w-6 h-6" />}
            title="Belum Ada Pesanan"
            description="Mulai belanja perlengkapan medis dan alat kesehatan resmi untuk fasilitas atau kebutuhan pribadi Anda."
            className="border-dashed bg-[#F8FAFC]"
            actions={
              <Link
                href="/katalog"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors"
              >
                <span>Jelajahi Katalog Produk</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          />
        ) : (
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
        )}
      </div>
    </div>
  )
}
