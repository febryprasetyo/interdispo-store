"use client"

import { useEffect } from "react"
import Link from "next/link"
import { User, UserPlus } from "lucide-react"
import type { Category } from "@/lib/api/types"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { isSafeHref } from "@/lib/cms/icon-map"

interface MobileCategoryMenuProps {
  isOpen: boolean
  onClose: () => void
  categories: Category[]
  userName?: string | null
  onOpenLogin: () => void
}

/**
 * Collapsible mobile navigation and category drawer inside the header.
 */
export function MobileCategoryMenu({
  isOpen,
  onClose,
  categories,
  userName,
  onOpenLogin,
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

      <div className="pt-2 border-t border-[#E2E8F0] flex gap-2">
        {userName ? (
          <Link
            href="/akun"
            onClick={onClose}
            className="flex-1 flex items-center justify-center gap-1.5 min-h-[44px] rounded-lg bg-[#EEF5FC] text-xs font-bold text-[#014EA2]"
          >
            <User className="w-4 h-4 text-[#014EA2]" />
            <span className="truncate">{userName}</span>
          </Link>
        ) : (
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
        )}
        <Link
          href="/lacak-pesanan"
          onClick={onClose}
          className="flex-1 flex items-center justify-center min-h-[44px] rounded-lg bg-[#01244D] text-white text-xs font-semibold"
        >
          Lacak Pesanan
        </Link>
      </div>
    </nav>
  )
}
