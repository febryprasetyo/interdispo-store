"use client"

import { Check, Package, X } from "lucide-react"
import { formatRupiah } from "@/lib/data/format"
import {
  TRUCKING_MIN_WEIGHT_GRAMS,
  type ShippingCategoryGroup,
  type ShippingCategoryId,
} from "./shipping-rate-utils"

export interface ShippingCategoryModalProps {
  open: boolean
  categories: ShippingCategoryGroup[]
  activeCategoryId: ShippingCategoryId | null
  totalWeightGrams?: number
  areaLabel?: string
  onSelectCategory: (group: ShippingCategoryGroup) => void
  onClose: () => void
}

function formatCategoryPriceRange(group: ShippingCategoryGroup): string {
  if (group.hasFreeOption && group.maxPrice === 0) return "GRATIS"
  if (group.minPrice === group.maxPrice) return formatRupiah(group.minPrice)
  return `${formatRupiah(group.minPrice)} - ${formatRupiah(group.maxPrice)}`
}

/**
 * Tokopedia-style Step 1 shipping modal: pick a delivery category (Ekonomi, Reguler, Next Day, Same Day, Instant, Kargo).
 */
export function ShippingCategoryModal({
  open,
  categories,
  activeCategoryId,
  totalWeightGrams,
  areaLabel,
  onSelectCategory,
  onClose,
}: ShippingCategoryModalProps) {
  if (!open) return null

  const weightKgText =
    typeof totalWeightGrams === "number" && totalWeightGrams > 0
      ? `${(totalWeightGrams / 1000).toFixed(1)} kg`
      : null

  const showDisabledCargo =
    typeof totalWeightGrams === "number" &&
    totalWeightGrams < TRUCKING_MIN_WEIGHT_GRAMS &&
    !categories.some((c) => c.id === "kargo")

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pilih Kategori Pengiriman"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[82dvh] bg-white rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 -ml-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <h2 className="text-base font-bold text-[#01244D]">Metode Pengiriman</h2>
        </div>

        {(areaLabel || weightKgText) ? (
          <div className="px-4 pt-3 pb-2 shrink-0">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 flex items-center gap-2 text-xs text-slate-600">
              <Package className="h-4 w-4 text-[#014EA2] shrink-0" aria-hidden="true" />
              <span>
                {areaLabel ? `Tujuan: ${areaLabel}` : "Estimasi pengiriman"}
                {weightKgText ? ` • Berat ${weightKgText}` : ""}
              </span>
            </div>
          </div>
        ) : null}

        <div
          role="radiogroup"
          aria-label="Kategori Pengiriman"
          className="flex-1 overflow-y-auto divide-y divide-slate-100 px-4 py-1"
        >
          {categories.map((group) => {
            const isSelected = activeCategoryId === group.id
            const priceLabel = formatCategoryPriceRange(group)

            return (
              <button
                key={group.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  onSelectCategory(group)
                  onClose()
                }}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-[#01244D]">
                      {group.label}
                    </span>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        priceLabel === "GRATIS" ? "text-[#15803D]" : "text-[#014EA2]"
                      }`}
                    >
                      ({priceLabel})
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Estimasi tiba {group.durationSummary} &bull; {group.rates.length} pilihan kurir
                  </p>
                </div>

                {isSelected ? (
                  <Check className="h-5 w-5 text-[#048987] shrink-0" aria-hidden="true" />
                ) : null}
              </button>
            )
          })}

          {showDisabledCargo ? (
            <div
              aria-disabled="true"
              className="py-3.5 flex items-center justify-between gap-3 opacity-55 select-none"
            >
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-slate-500">Kargo</p>
                <p className="text-xs text-slate-400">
                  Tersedia untuk berat pesanan minimal 5 kg
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
