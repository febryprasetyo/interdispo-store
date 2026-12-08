"use client"

import {
  LayoutDashboard,
  ShoppingBag,
  RotateCcw,
  MapPin,
  User,
  KeyRound,
  LogOut,
  Coins,
} from "lucide-react"
import type { UserProfile } from "@/context/AuthContext"
import type { AccountTab } from "./types"

export interface AccountSidebarProps {
  user: UserProfile
  activeTab: AccountTab
  hasSelectedOrder: boolean
  ordersCount?: number
  returnsCount?: number
  addressesCount?: number
  onSelectTab: (tab: AccountTab) => void
  onLogout: () => void
}

const NAV_ITEMS: { id: AccountTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "pesanan", label: "Pesanan", icon: ShoppingBag },
  { id: "poin", label: "Poin Saya", icon: Coins },
  { id: "retur", label: "Retur & Komplain", icon: RotateCcw },
  { id: "alamat", label: "Daftar Alamat", icon: MapPin },
  { id: "profil", label: "Akun Saya", icon: User },
  { id: "password", label: "Ubah Kata Sandi", icon: KeyRound },
]

export function AccountSidebar({
  user,
  activeTab,
  hasSelectedOrder,
  ordersCount = 0,
  returnsCount = 0,
  addressesCount = 0,
  onSelectTab,
  onLogout,
}: AccountSidebarProps) {
  const badgeForTab = (tab: AccountTab): number => {
    if (tab === "pesanan") return ordersCount
    if (tab === "retur") return returnsCount
    if (tab === "alamat") return addressesCount
    return 0
  }

  return (
    <aside className="w-full lg:w-72 shrink-0 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="p-5 border-b border-slate-100 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[#EEF5FC] text-[#014EA2] font-bold flex items-center justify-center text-base border border-[#C5DCFA]">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#01244D] truncate">{user.name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
        </div>
      </div>

      <nav className="p-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive =
            (activeTab === item.id && !hasSelectedOrder) ||
            (hasSelectedOrder && item.id === "pesanan")
          const count = badgeForTab(item.id)
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#014EA2] text-white"
                  : "text-slate-700 hover:bg-[#EEF5FC] hover:text-[#014EA2]"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {count > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-bold shrink-0 ${
                    isActive
                      ? "bg-white/20 text-white"
                      : item.id === "retur"
                        ? "bg-[#F0FBFB] text-[#048987] border border-[#048987]/20"
                        : "bg-[#EEF5FC] text-[#014EA2]"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}

        <div className="pt-2 mt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs sm:text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </nav>
    </aside>
  )
}
