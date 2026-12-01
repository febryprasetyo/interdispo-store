"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, LayoutGrid, PackageSearch, ShoppingCart } from "lucide-react"
import { useCart } from "@/context/CartContext"

export function MobileNav() {
  const pathname = usePathname()
  const { totalItems, openDrawer } = useCart()

  const navLinks = [
    { href: "/", label: "Beranda", icon: Home, active: pathname === "/" },
    {
      href: "/katalog",
      label: "Kategori",
      icon: LayoutGrid,
      active: pathname.startsWith("/katalog") || pathname.startsWith("/produk"),
    },
    {
      href: "/lacak-pesanan",
      label: "Lacak",
      icon: PackageSearch,
      active: pathname.startsWith("/lacak-pesanan"),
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

        <button
          type="button"
          onClick={openDrawer}
          aria-label={`Keranjang belanja, ${totalItems} item`}
          className="relative flex flex-col items-center justify-center min-h-[56px] py-1.5 text-[11px] font-semibold text-slate-600 hover:text-brand-primary transition-colors"
        >
          <span className="relative">
            <ShoppingCart className="w-5 h-5 mb-0.5" aria-hidden="true" />
            {totalItems > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-teal text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                {totalItems}
              </span>
            )}
          </span>
          <span>Keranjang</span>
        </button>
      </div>
    </nav>
  )
}
