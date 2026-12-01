"use client"

import { useId, useState, type ReactNode } from "react"
import { ChevronDown, ShieldCheck } from "lucide-react"
import type { Category } from "@/lib/api/types"
import type { IzinEdarFilter } from "./useCatalogFilters"

const IZIN_EDAR_OPTIONS: ReadonlyArray<{
  value: IzinEdarFilter
  label: string
}> = [
  { value: "all", label: "Semua Izin Edar" },
  { value: "akd", label: "AKD (Alkes Dalam Negeri)" },
  { value: "akl", label: "AKL (Alkes Luar Negeri)" },
]

interface CollapsibleSectionProps {
  title: ReactNode
  isOpen: boolean
  onToggle: () => void
  children: ReactNode
}

function CollapsibleSection({
  title,
  isOpen,
  onToggle,
  children,
}: CollapsibleSectionProps) {
  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full px-4 py-3 bg-[#F8FAFC] flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#01244D] hover:bg-slate-100 transition-colors"
      >
        <span>{title}</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      {isOpen && children}
    </div>
  )
}

export interface CatalogFilterPanelProps {
  categories: Category[]
  totalAllProducts: number
  activeCategorySlug: string
  onSelectCategory: (slug: string) => void
  minPriceInput: string
  maxPriceInput: string
  onMinPriceChange: (value: string) => void
  onMaxPriceChange: (value: string) => void
  hasAppliedPrice: boolean
  onApplyPrice: (e?: React.FormEvent) => void
  onResetPrice: () => void
  izinEdar: IzinEdarFilter
  onIzinEdarChange: (value: IzinEdarFilter) => void
  inStockOnly: boolean
  onInStockChange: (value: boolean) => void
  onSelectClose?: () => void
}

/**
 * Shared 4-section collapsible catalog filter panel used by both
 * the desktop sidebar and the mobile filter drawer.
 */
export function CatalogFilterPanel({
  categories,
  totalAllProducts,
  activeCategorySlug,
  onSelectCategory,
  minPriceInput,
  maxPriceInput,
  onMinPriceChange,
  onMaxPriceChange,
  hasAppliedPrice,
  onApplyPrice,
  onResetPrice,
  izinEdar,
  onIzinEdarChange,
  inStockOnly,
  onInStockChange,
  onSelectClose,
}: CatalogFilterPanelProps) {
  const radioGroupId = useId()
  const [isCategoryOpen, setIsCategoryOpen] = useState(true)
  const [isPriceOpen, setIsPriceOpen] = useState(true)
  const [isIzinEdarOpen, setIsIzinEdarOpen] = useState(true)
  const [isStockOpen, setIsStockOpen] = useState(true)

  return (
    <div className="space-y-4">
      <CollapsibleSection
        title="Kategori Produk"
        isOpen={isCategoryOpen}
        onToggle={() => setIsCategoryOpen((prev) => !prev)}
      >
        <div className="p-3">
          <ul className="space-y-1">
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory("")
                  onSelectClose?.()
                }}
                className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors ${
                  !activeCategorySlug
                    ? "bg-[#EEF5FC] text-[#014EA2] font-semibold border border-[#014EA2]"
                    : "text-slate-700 hover:bg-slate-100 border border-transparent"
                }`}
              >
                <span>Semua Kategori</span>
                <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.2 rounded-full bg-white text-slate-600 border border-slate-200">
                  {totalAllProducts}
                </span>
              </button>
            </li>
            {categories.map((cat) => {
              const isActive = activeCategorySlug === cat.slug
              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.slug)
                      onSelectClose?.()
                    }}
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                      isActive
                        ? "bg-[#EEF5FC] text-[#014EA2] font-semibold border border-[#014EA2]"
                        : "text-slate-700 hover:bg-slate-100 border border-transparent"
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    <span
                      className={`font-mono tabular-nums text-[11px] px-1.5 py-0.2 rounded-full shrink-0 border ${
                        isActive
                          ? "bg-[#014EA2] text-white border-[#014EA2]"
                          : "bg-white text-slate-600 border-slate-200"
                      }`}
                    >
                      {cat.skuCount}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Rentang Harga (Rp)"
        isOpen={isPriceOpen}
        onToggle={() => setIsPriceOpen((prev) => !prev)}
      >
        <form
          onSubmit={(e) => {
            onApplyPrice(e)
            onSelectClose?.()
          }}
          className="p-3 space-y-2.5"
        >
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600">
              Harga Minimum
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={minPriceInput}
                onChange={(e) =>
                  onMinPriceChange(e.target.value.replace(/\D/g, ""))
                }
                placeholder="0"
                className="w-full min-h-[38px] pl-9 pr-3 rounded-lg border border-slate-300 text-xs text-slate-900 font-mono focus:outline-none focus:border-[#014EA2]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600">
              Harga Maksimum
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={maxPriceInput}
                onChange={(e) =>
                  onMaxPriceChange(e.target.value.replace(/\D/g, ""))
                }
                placeholder="500.000"
                className="w-full min-h-[38px] pl-9 pr-3 rounded-lg border border-slate-300 text-xs text-slate-900 font-mono focus:outline-none focus:border-[#014EA2]"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 min-h-[36px] rounded-lg bg-[#014EA2] text-white text-xs font-bold hover:bg-[#01244D] transition-colors"
            >
              Terapkan
            </button>
            {hasAppliedPrice && (
              <button
                type="button"
                onClick={onResetPrice}
                className="px-3 min-h-[36px] rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </CollapsibleSection>

      <CollapsibleSection
        title={
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#048987]" aria-hidden="true" />
            Izin Edar Kemenkes
          </span>
        }
        isOpen={isIzinEdarOpen}
        onToggle={() => setIsIzinEdarOpen((prev) => !prev)}
      >
        <div className="p-3 space-y-1.5" role="radiogroup">
          {IZIN_EDAR_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`flex items-center gap-2.5 min-h-[38px] px-3 py-1.5 rounded-lg border cursor-pointer text-xs transition-colors ${
                izinEdar === opt.value
                  ? "bg-[#EEF5FC] border-[#014EA2] text-[#01244D] font-semibold"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name={`izin-edar-${radioGroupId}`}
                value={opt.value}
                checked={izinEdar === opt.value}
                onChange={() => {
                  onIzinEdarChange(opt.value)
                  onSelectClose?.()
                }}
                className="w-3.5 h-3.5 accent-[#014EA2]"
              />
              <span className="leading-snug">{opt.label}</span>
            </label>
          ))}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Ketersediaan Stok"
        isOpen={isStockOpen}
        onToggle={() => setIsStockOpen((prev) => !prev)}
      >
        <div className="p-3">
          <label className="flex items-center gap-2.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                onInStockChange(e.target.checked)
                onSelectClose?.()
              }}
              className="w-3.5 h-3.5 rounded accent-[#014EA2]"
            />
            <span className="text-xs font-medium text-slate-700">
              Hanya Stok Tersedia
            </span>
          </label>
        </div>
      </CollapsibleSection>
    </div>
  )
}
