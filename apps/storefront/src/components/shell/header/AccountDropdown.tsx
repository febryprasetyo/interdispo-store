"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import {
  ChevronDown,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  User,
} from "lucide-react"

interface AccountDropdownProps {
  userName: string
  userEmail: string
  onLogout: () => void
}

const ACCOUNT_MENU_ITEMS = [
  { href: "/akun?tab=dashboard", label: "Dashboard Akun", icon: LayoutDashboard },
  { href: "/akun?tab=pesanan", label: "Riwayat Pesanan", icon: Package },
  { href: "/akun?tab=retur", label: "Retur & Komplain", icon: RotateCcw },
  { href: "/akun?tab=alamat", label: "Daftar Alamat", icon: MapPin },
  { href: "/akun?tab=profil", label: "Profil Saya", icon: User },
  { href: "/akun?tab=password", label: "Ubah Kata Sandi", icon: KeyRound },
] as const

/**
 * Desktop customer account dropdown menu with quick links to all 6 profile tabs.
 */
export function AccountDropdown({
  userName,
  userEmail,
  onLogout,
}: AccountDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative hidden lg:block shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-lg bg-[#EEF5FC] hover:bg-[#E1EEFB] text-[#014EA2] border border-[#C5DCFA] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2]"
      >
        <User className="w-4 h-4 shrink-0 text-[#014EA2]" aria-hidden="true" />
        <span className="max-w-[120px] truncate font-bold text-[#01244D]">
          {userName}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#014EA2] transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Menu Akun Pelanggan"
          className="absolute right-0 top-full mt-2 w-64 bg-white border border-[#E2E8F0] rounded-xl shadow-lg overflow-hidden z-50"
        >
          <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0]">
            <div className="text-xs font-bold text-[#01244D] truncate">{userName}</div>
            {userEmail && (
              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                {userEmail}
              </div>
            )}
          </div>

          <div className="py-1.5">
            {ACCOUNT_MENU_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-[#EEF5FC] hover:text-[#014EA2] transition-colors"
                >
                  <Icon className="w-4 h-4 text-[#014EA2] shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </div>

          <div className="border-t border-[#E2E8F0] p-1.5 bg-[#F8FAFC]">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false)
                onLogout()
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-red-50 hover:text-[#DD0E1A] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
