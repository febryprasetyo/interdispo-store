"use client"

import { useState, useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ShoppingCart, X, Menu, User, UserPlus } from "lucide-react"
import type { Category } from "@/lib/api/types"
import { useCart } from "@/context/CartContext"
import { useAuth } from "@/context/AuthContext"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { AccountDropdown } from "./header/AccountDropdown"
import { CategoryDropdown } from "./header/CategoryDropdown"
import { InstantSearchBar } from "./header/InstantSearchBar"
import { DesktopNavBar } from "./header/DesktopNavBar"
import { MobileCategoryMenu } from "./header/MobileCategoryMenu"
import { LoginModal } from "./header/LoginModal"

/**
 * Primary storefront sticky header orchestrating brand logo, category menu,
 * instant search, account/cart actions, navigation bar, and login modal.
 */
export function Header({ categories }: { categories: Category[] }) {
  const router = useRouter()
  const { totalItems, openDrawer } = useCart()
  const { user, logout } = useAuth()
  const { branding } = useStoreSettings()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isLoginOpen, setIsLoginOpen] = useState(false)


  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), [])
  const openLoginModal = useCallback(() => setIsLoginOpen(true), [])
  const closeLoginModal = useCallback(() => setIsLoginOpen(false), [])

  async function handleLogoutClick() {
    await logout()
    router.push("/")
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 md:py-3 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-3 gap-y-2.5 lg:gap-5">
          <Link
            href="/"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2] rounded-lg"
            aria-label={`${branding.storeName} Beranda`}
          >
            <img
              src={branding.logoUrl}
              alt={branding.logoAlt || branding.storeName}
              className="h-8 sm:h-10 w-auto max-w-[150px] sm:max-w-none object-contain shrink-0"
            />
          </Link>

          <CategoryDropdown categories={categories} />

          <div className="order-last basis-full md:order-none md:basis-auto flex-1 min-w-0 md:flex">
            <InstantSearchBar />
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 text-xs font-semibold">
            {user ? (
              <AccountDropdown
                userName={user.name}
                userEmail={user.email}
                onLogout={handleLogoutClick}
              />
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
              aria-label="Buka menu kategori"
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
          userEmail={user?.email}
          onOpenLogin={openLoginModal}
          onLogout={handleLogoutClick}
        />
      </header>

      <LoginModal open={isLoginOpen} onClose={closeLoginModal} />
    </>
  )
}
