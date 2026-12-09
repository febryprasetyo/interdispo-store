"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { ArrowRight, ChevronDown, LayoutGrid } from "lucide-react"
import type { Category } from "@/lib/api/types"
import { categoryHref } from "@/lib/seo/category-href"

interface CategoryDropdownProps {
  categories: Category[]
}

/**
 * Desktop category menu button and dropdown list in the storefront header.
 */
export function CategoryDropdown({ categories }: CategoryDropdownProps) {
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
    <div ref={containerRef} className="relative hidden md:block shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg bg-[#E8F2FC] hover:bg-[#D8E9FA] text-[#014EA2] text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2]"
      >
        <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Kategori</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Pilih Kategori Produk"
          className="absolute left-0 top-full mt-2 w-72 bg-white border border-[#E2E8F0] rounded-xl shadow-lg overflow-hidden z-50"
        >
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-[#01244D]">
            Kategori Produk Resmi
          </div>
          <div className="divide-y divide-slate-100">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={categoryHref(cat.slug)}
                onClick={() => setIsOpen(false)}
                role="menuitem"
                className="flex items-center justify-between px-4 py-2.5 hover:bg-[#EEF5FC] transition-colors"
              >
                <span className="text-xs font-semibold text-[#0F172A]">{cat.name}</span>
                <span className="text-[11px] font-medium text-[#048987]">
                  {cat.skuCount} Produk &bull; {cat.variantCount} Varian
                </span>
              </Link>
            ))}
          </div>
          <Link
            href="/katalog"
            onClick={() => setIsOpen(false)}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#EEF5FC] hover:bg-[#014EA2] text-[#014EA2] hover:text-white text-xs font-bold border-t border-[#E2E8F0] transition-colors"
          >
            <span>Lihat Semua Katalog</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  )
}
