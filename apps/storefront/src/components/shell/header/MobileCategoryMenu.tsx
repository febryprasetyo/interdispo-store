"use client"

import { useEffect } from "react"
import Link from "next/link"
import {
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  User,
  UserPlus,
} from "lucide-react"
import type { Category } from "@/lib/api/types"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { isSafeHref } from "@/lib/cms/icon-map"

interface MobileCategoryMenuProps {
  isOpen: boolean
  onClose: () => void
  categories: Category[]
  userName?: string | null
  userEmail?: string | null
  onOpenLogin: () => void
  onLogout?: () => void
}

const MOBILE_ACCOUNT_SHORTCUTS = [
  { href: "/akun?tab=dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/akun?tab=pesanan", label: "Pesanan", icon: Package },
  { href: "/akun?tab=retur", label: "Retur", icon: RotateCcw },
  { href: "/akun?tab=alamat", label: "Alamat", icon: MapPin },
  { href: "/akun?tab=profil", label: "Profil", icon: User },
  { href: "/akun?tab=password", label: "Kata Sandi", icon: KeyRound },
] as const

/**
 * Collapsible mobile navigation and category drawer inside the header.
 */
export function MobileCategoryMenu({
  isOpen,
  onClose,
  categories,
  userName,
  userEmail,
  onOpenLogin,
  onLogout,
}: MobileCategoryMenuProps) {
  // Menu navigasi sama dengan header desktop: dari CMS Brand & Navigasi.
  const { headerNavLinks } = useStoreSettings()
  const navLinks = headerNavLinks
    .filter((item) => item.isActive !== false && isSafeHref(item.href))
    .sort((a, b) => a.sortOrder - b.sortOrder)

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <nav
      aria-label="Menu"
      className="md:hidden bg-white border-t border-[#E2E8F0] px-4 py-3 space-y-1 text-sm"
    >
      {navLinks.length > 0 && (
        <div className="pb-2 border-b border-slate-100 grid grid-cols-2 gap-2 text-xs font-bold">
          {navLinks.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onClick={onClose}
              target={item.openInNewTab ? "_blank" : undefined}
              rel={item.openInNewTab ? "noopener noreferrer" : undefined}
              className="p-2.5 rounded-lg bg-[#EEF5FC] text-[#014EA2] text-center"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}

      <div className="pt-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1">
          Kategori Produk
        </div>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/katalog?kategori=${cat.slug}`}
            onClick={onClose}
            className="flex items-center justify-between min-h-[40px] px-3 rounded-lg hover:bg-[#F8FAFC] text-slate-700 font-medium"
          >
            <span>{cat.name}</span>
            <span className="text-xs text-[#048987]">
              {cat.skuCount} Produk
            </span>
          </Link>
        ))}
      </div>

      {userName ? (
        <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#EEF5FC] border border-[#C5DCFA] flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-[#014EA2]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#01244D] truncate">{userName}</div>
                {userEmail && (
                  <div className="text-[11px] text-slate-500 truncate">{userEmail}</div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {MOBILE_ACCOUNT_SHORTCUTS.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#014EA2] text-[11px] font-semibold text-[#0F172A] hover:text-[#014EA2] transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#014EA2]" aria-hidden="true" />
                    <span className="truncate max-w-full">{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="flex gap-2">
            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onLogout()
                }}
                className="flex-1 flex items-center justify-center gap-1.5 min-h-[44px] rounded-lg border border-red-200 bg-red-50 text-[#DD0E1A] text-xs font-bold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Keluar Akun</span>
              </button>
            )}
            <Link
              href="/lacak-pesanan"
              onClick={onClose}
              className="flex-1 flex items-center justify-center min-h-[44px] rounded-lg bg-[#01244D] text-white text-xs font-semibold"
            >
              Lacak Pesanan
            </Link>
          </div>
        </div>
      ) : (
        <div className="pt-2 border-t border-[#E2E8F0] flex gap-2">
          <div className="flex-1 flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenLogin()
              }}
              className="flex-1 flex items-center justify-center gap-1 min-h-[44px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
            >
              <User className="w-3.5 h-3.5 text-[#014EA2]" />
              <span>Masuk</span>
            </button>
            <Link
              href="/daftar"
              onClick={onClose}
              className="flex-1 flex items-center justify-center gap-1 min-h-[44px] rounded-lg bg-[#EEF5FC] text-xs font-bold text-[#014EA2]"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Daftar</span>
            </Link>
          </div>
          <Link
            href="/lacak-pesanan"
            onClick={onClose}
            className="flex-1 flex items-center justify-center min-h-[44px] rounded-lg bg-[#01244D] text-white text-xs font-semibold"
          >
            Lacak Pesanan
          </Link>
        </div>
      )}
    </nav>
  )
}
