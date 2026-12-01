"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ShoppingCart, X, Menu, User, LogOut, UserPlus } from "lucide-react"
import { getCategories } from "@/lib/data/catalog"
import { storefrontApi } from "@/lib/api/client"
import type { Category } from "@/lib/api/types"
import { useCart } from "@/context/CartContext"
import { useAuth } from "@/context/AuthContext"
import { CategoryDropdown } from "./header/CategoryDropdown"
import { InstantSearchBar } from "./header/InstantSearchBar"
import { DesktopNavBar } from "./header/DesktopNavBar"
import { MobileCategoryMenu } from "./header/MobileCategoryMenu"
import { LoginModal } from "./header/LoginModal"

/**
 * Primary storefront sticky header orchestrating brand logo, category menu,
 * instant search, account/cart actions, navigation bar, and login modal.
 */
export function Header() {
  const router = useRouter()
  const { totalItems, openDrawer } = useCart()
  const { user, logout } = useAuth()
  const [categories, setCategories] = useState<Category[]>(() => getCategories())
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isLoginOpen, setIsLoginOpen] = useState(false)

  useEffect(() => {
    let ignore = false
    storefrontApi
      .getCategories()
      .then((data) => {
        if (!ignore && data.length > 0) {
          setCategories(data)
        }
      })
      .catch(() => {
        // keep initial fallback categories
      })
    return () => {
      ignore = true
    }
  }, [])

  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), [])
  const openLoginModal = useCallback(() => setIsLoginOpen(true), [])
  const closeLoginModal = useCallback(() => setIsLoginOpen(false), [])

  function handleLogoutClick() {
    logout()
    router.push("/")
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 lg:gap-5">
          <Link
            href="/"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2] rounded-lg"
            aria-label="Interdispo Store Beranda"
          >
            <img
              src="/images/logo-interdispo.png"
              alt="Interdispo"
              className="h-9 sm:h-10 w-auto object-contain shrink-0"
            />
          </Link>

          <CategoryDropdown categories={categories} />

          <InstantSearchBar />

          <div className="flex items-center gap-2.5 shrink-0 text-xs font-semibold">
            {user ? (
              <div className="hidden lg:inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-lg bg-[#EEF5FC] text-[#014EA2] border border-[#C5DCFA]">
                <Link
                  href="/akun"
                  className="flex items-center gap-1.5 hover:underline"
                  title="Buka Dashboard Akun"
                >
                  <User className="w-4 h-4 shrink-0 text-[#014EA2]" aria-hidden="true" />
                  <span className="max-w-[120px] truncate font-bold text-[#01244D]">
                    {user.name}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  title="Keluar akun"
                  aria-label="Keluar akun"
                  className="p-1 ml-1 text-slate-400 hover:text-[#DD0E1A] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="hidden lg:inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={openLoginModal}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg border border-[#E2E8F0] hover:border-[#014EA2] text-[#0F172A] hover:text-[#014EA2] font-semibold transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#014EA2]" aria-hidden="true" />
                  <span>Masuk</span>
                </button>
                <Link
                  href="/daftar"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg bg-[#EEF5FC] hover:bg-[#DCEBFB] text-[#014EA2] font-bold transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Daftar</span>
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Buka keranjang belanja, ${totalItems} item`}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2]"
            >
              <ShoppingCart className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#DD0E1A] font-mono text-[10px] leading-none tabular-nums">
                {totalItems}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu kategori"
              aria-expanded={isMobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <DesktopNavBar />

        <MobileCategoryMenu
          isOpen={isMobileMenuOpen}
          onClose={closeMobileMenu}
          categories={categories}
          userName={user?.name}
          onOpenLogin={openLoginModal}
        />
      </header>

      <LoginModal open={isLoginOpen} onClose={closeLoginModal} />
    </>
  )
}
