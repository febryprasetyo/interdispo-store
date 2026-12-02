"use client"

import Link from "next/link"
import { useWhatsAppHref } from "@/context/CmsContactContext"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { isSafeHref } from "@/lib/cms/icon-map"
import type { StoreNavLinkItem } from "@/lib/api/types"

const UTILITY_SERVICE_HREFS = new Set(["/lokasi-toko", "/lacak-pesanan", "/edukasi"])

const FALLBACK_PRIMARY_LINKS: StoreNavLinkItem[] = [
  { id: "nav-all", label: "Semua Katalog", href: "/katalog", isActive: true, sortOrder: 1 },
  { id: "nav-popular", label: "Produk Terlaris", href: "/katalog?sort=popular", isActive: true, sortOrder: 2 },
  { id: "nav-promo", label: "Promo Spesial", href: "/katalog?sort=discount", isActive: true, sortOrder: 3 },
  { id: "nav-newest", label: "Produk Terbaru", href: "/katalog?sort=newest", isActive: true, sortOrder: 4 },
]

function renderNavLink(item: StoreNavLinkItem, className: string) {
  const isExternal = Boolean(item.openInNewTab) || /^https?:\/\//i.test(item.href)
  const content = (
    <>
      <span>{item.label}</span>
      {item.badge ? (
        <span className="ml-1.5 rounded-full bg-[#05B2B0] px-1.5 py-0.5 text-[10px] font-bold text-[#01244D]">
          {item.badge}
        </span>
      ) : null}
    </>
  )
  if (isExternal) {
    return (
      <a
        key={item.id}
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {content}
      </a>
    )
  }
  return (
    <Link key={item.id} href={item.href} className={className}>
      {content}
    </Link>
  )
}

/**
 * Desktop sub-navigation bar for CMS-managed catalog curation and service links.
 */
export function DesktopNavBar() {
  const waHref = useWhatsAppHref()
  const { headerNavLinks } = useStoreSettings()

  const activeLinks = headerNavLinks
    .filter((item) => item.isActive !== false && isSafeHref(item.href))
    .sort((a, b) => a.sortOrder - b.sortOrder)

  const primaryLinks = activeLinks.filter((item) => !UTILITY_SERVICE_HREFS.has(item.href))
  const serviceLinks = activeLinks.filter((item) => UTILITY_SERVICE_HREFS.has(item.href))
  const leftLinks = primaryLinks.length > 0 ? primaryLinks : FALLBACK_PRIMARY_LINKS

  return (
    <nav
      aria-label="Navigasi Utama Toko"
      className="hidden md:block bg-[#014EA2] text-white text-xs border-t border-[#01356e]"
    >
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-5 font-semibold whitespace-nowrap">
          {leftLinks.map((item) =>
            renderNavLink(item, "inline-flex items-center hover:text-white/80 transition-colors")
          )}
        </div>

        <div className="flex items-center gap-5 font-medium whitespace-nowrap text-slate-200">
          {serviceLinks.map((item) =>
            renderNavLink(item, "inline-flex items-center hover:text-white transition-colors")
          )}
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors font-semibold"
          >
            Hubungi Kami
          </a>
        </div>
      </div>
    </nav>
  )
}
