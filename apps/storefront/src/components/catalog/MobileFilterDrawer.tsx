"use client"

import { useEffect, type ReactNode } from "react"
import { SlidersHorizontal, X } from "lucide-react"

export interface MobileFilterDrawerProps {
  open: boolean
  onClose: () => void
  resultCount: number
  children: ReactNode
}

/**
 * Mobile slide-over drawer hosting the catalog filter panel.
 */
export function MobileFilterDrawer({
  open,
  onClose,
  resultCount,
  children,
}: MobileFilterDrawerProps) {
  useEffect(() => {
    if (!open) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex"
      role="dialog"
      aria-modal="true"
      aria-label="Filter Produk Mobile"
    >
      <div
        className="fixed inset-0 bg-slate-900/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-xs bg-white h-full flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 bg-[#01244D] text-white">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span className="font-bold text-sm">Filter Katalog Produk</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup filter"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        <div className="p-4 border-t border-slate-200 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-lg bg-[#014EA2] text-white text-sm font-bold hover:bg-[#01244D] transition-colors"
          >
            Lihat {resultCount} Produk
          </button>
        </div>
      </div>
    </div>
  )
}
