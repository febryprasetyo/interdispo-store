"use client"

import { X } from "lucide-react"
import { formatRupiah } from "@/lib/data/format"
import type { Category } from "@/lib/api/types"
import type { IzinEdarFilter } from "@/lib/catalog/catalog-params"

export interface ActiveFilterChipsProps {
  activeCategory?: Category
  activeQuery: string
  izinEdar: IzinEdarFilter
  inStockOnly: boolean
  appliedMinPrice: number | null
  appliedMaxPrice: number | null
  onClearCategory: () => void
  onClearQuery: () => void
  onClearIzinEdar: () => void
  onClearInStock: () => void
  onClearPrice: () => void
  onResetAll: () => void
}

/**
 * Displays removable filter chips for currently active catalog filters.
 */
export function ActiveFilterChips({
  activeCategory,
  activeQuery,
  izinEdar,
  inStockOnly,
  appliedMinPrice,
  appliedMaxPrice,
  onClearCategory,
  onClearQuery,
  onClearIzinEdar,
  onClearInStock,
  onClearPrice,
  onResetAll,
}: ActiveFilterChipsProps) {
  const hasPriceFilter = appliedMinPrice !== null || appliedMaxPrice !== null
  const hasAnyChip =
    Boolean(activeCategory) ||
    Boolean(activeQuery) ||
    izinEdar !== "all" ||
    inStockOnly ||
    hasPriceFilter

  if (!hasAnyChip) return null

  return (
    <div className="flex items-center flex-wrap gap-2 mb-5">
      {activeCategory && (
        <button
          type="button"
          onClick={onClearCategory}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF5FC] text-[#014EA2] border border-[#014EA2]/30 text-xs font-semibold hover:bg-[#014EA2] hover:text-white transition-colors"
        >
          <span>Kategori: {activeCategory.name}</span>
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
      {activeQuery && (
        <button
          type="button"
          onClick={onClearQuery}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF5FC] text-[#014EA2] border border-[#014EA2]/30 text-xs font-semibold hover:bg-[#014EA2] hover:text-white transition-colors"
        >
          <span>Pencarian: &ldquo;{activeQuery}&rdquo;</span>
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
      {izinEdar !== "all" && (
        <button
          type="button"
          onClick={onClearIzinEdar}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#15803D] border border-[#15803D]/30 text-xs font-semibold"
        >
          <span>Izin Edar: {izinEdar.toUpperCase()}</span>
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
      {inStockOnly && (
        <button
          type="button"
          onClick={onClearInStock}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#15803D] border border-[#15803D]/30 text-xs font-semibold"
        >
          <span>Stok Tersedia</span>
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
      {hasPriceFilter && (
        <button
          type="button"
          onClick={onClearPrice}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF5FC] text-[#014EA2] border border-[#014EA2]/30 text-xs font-semibold"
        >
          <span>
            Harga:{" "}
            {appliedMinPrice !== null ? formatRupiah(appliedMinPrice) : "Rp 0"}{" "}
            –{" "}
            {appliedMaxPrice !== null ? formatRupiah(appliedMaxPrice) : "Maks"}
          </span>
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={onResetAll}
        className="text-xs font-semibold text-slate-600 hover:text-[#DD0E1A] underline px-2 py-1"
      >
        Hapus Semua
      </button>
    </div>
  )
}
