"use client"

import Image from "next/image"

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
import { Skeleton, SkeletonCircle } from "@/components/ui"

/**
 * Primary storefront sticky header orchestrating brand logo, category menu,
 * instant search, account/cart actions, navigation bar, and login modal.
 */
export function Header({ categories }: { categories: Category[] }) {
  const router = useRouter()
  const { totalItems, openDrawer } = useCart()
  const { user, authStatus, logout } = useAuth()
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
        <div className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 py-2 md:py-3 flex flex-nowrap items-center justify-between gap-2 sm:gap-3 lg:gap-5">
          <Link
            href="/"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2] rounded-lg"
            aria-label={`${branding.storeName} Beranda`}
          >
            <Image
              src={branding.logoUrl}
              alt={branding.logoAlt || branding.storeName}
              width={0}
              height={0}
              sizes="160px"
              unoptimized
              priority
              className="h-7 sm:h-9 md:h-10 w-auto max-w-[82px] sm:max-w-[150px] md:max-w-none object-contain shrink-0"
            />
          </Link>

          <CategoryDropdown categories={categories} />

          <div className="flex-1 min-w-0 flex">
            <InstantSearchBar />
          </div>

          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0 text-xs font-semibold">
            {user ? (
              <AccountDropdown
                userName={user.name}
                userEmail={user.email}
                onLogout={handleLogoutClick}
              />
            ) : authStatus === "pending" ? (
              <div
                aria-hidden="true"
                data-testid="header-auth-pending"
                className="hidden lg:inline-flex items-center gap-2 min-h-[44px] w-[150px] px-2 rounded-lg"
              >
                <SkeletonCircle className="w-8 h-8" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-2.5 w-2/3" tone="soft" />
                </div>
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
              title="Keranjang belanja"
              aria-label={`Buka keranjang belanja, ${totalItems} item`}
              className="relative inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-lg text-[#0F172A] hover:bg-slate-100 hover:text-[#014EA2] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2]"
            >
              <ShoppingCart className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="absolute -top-0.5 -right-0.5 sm:top-0.5 sm:right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DD0E1A] text-white font-mono text-[10px] font-bold leading-none tabular-nums flex items-center justify-center">
                {totalItems}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Buka menu kategori"
              aria-expanded={isMobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <DesktopNavBar />

        <MobileCategoryMenu
          isOpen={isMobileMenuOpen}
          onClose={closeMobileMenu}
          userName={user?.name}
          userEmail={user?.email}
          isAuthPending={authStatus === "pending"}
          onOpenLogin={openLoginModal}
          onLogout={handleLogoutClick}
        />
      </header>

      <LoginModal open={isLoginOpen} onClose={closeLoginModal} />
    </>
  )
}
