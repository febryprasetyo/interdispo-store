"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, LayoutGrid, PackageSearch, User } from "lucide-react"

export function MobileNav() {
  const pathname = usePathname()

  // Hide bottom nav on checkout so the sticky "Bayar Sekarang" bar owns the bottom edge.
  if (pathname.startsWith("/checkout")) return null

  const navLinks = [
    { href: "/", label: "Beranda", icon: Home, active: pathname === "/" },
    {
      href: "/katalog",
      label: "Katalog",
      icon: LayoutGrid,
      active: pathname.startsWith("/katalog") || pathname.startsWith("/produk"),
    },
    {
      href: "/lacak-pesanan",
      label: "Lacak",
      icon: PackageSearch,
      active: pathname.startsWith("/lacak-pesanan"),
    },
    {
      href: "/akun",
      label: "Akun",
      icon: User,
      active:
        pathname.startsWith("/akun") ||
        pathname.startsWith("/masuk") ||
        pathname.startsWith("/daftar"),
    },
  ]

  return (
    <nav
      aria-label="Navigasi Mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border"
    >
      <div className="grid grid-cols-4">
        {navLinks.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center min-h-[56px] py-1.5 text-[11px] font-semibold transition-colors ${
                item.active ? "text-brand-primary" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
