"use client"

import Image from "next/image"

import { useMemo, useState } from "react"
import { AlertCircle, ChevronRight, Loader2, ShieldCheck, Truck, Zap } from "lucide-react"
import type { ProviderMode } from "@interdispo/shared-types"
import type { BiteshipRateOption } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"
import { getCourierIconUrl } from "@/lib/couriers/courier-icons"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { ShippingCategoryModal } from "./ShippingCategoryModal"
import { ShippingMethodModal } from "./ShippingMethodModal"
import {
  classifyShippingCategory,
  groupShippingRatesByCategory,
  SHIPPING_CATEGORY_LABELS,
} from "./shipping-rate-utils"

export interface CheckoutShippingSelectorProps {
  rates: BiteshipRateOption[]
  selectedRate: BiteshipRateOption | null
  onSelectRate: (rate: BiteshipRateOption) => void
  insuranceEnabled: boolean
  onToggleInsurance: (enabled: boolean) => void
  isFreeShippingEligible: boolean
  areaLabel?: string
  totalWeightGrams?: number
  insuranceFeeAmount?: number
  isLoadingRates?: boolean
  ratesError?: string | null
  shippingMode?: ProviderMode
}

export function getEffectiveShippingFee(
  rate: BiteshipRateOption | null,
  isFreeShippingEligible: boolean
): number {
  if (!rate) return 0
  if (isFreeShippingEligible && !rate.is_instant) {
    return 0
  }
  return rate.price
}

export function CheckoutShippingSelector({
  rates,
  selectedRate,
  onSelectRate,
  insuranceEnabled,
  onToggleInsurance,
  isFreeShippingEligible,
  areaLabel,
  totalWeightGrams,
  insuranceFeeAmount,
  isLoadingRates = false,
  ratesError = null,
  shippingMode,
}: CheckoutShippingSelectorProps) {
  const { branding, businessRules, policies } = useStoreSettings()
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
  const [isCourierModalOpen, setIsCourierModalOpen] = useState(false)
  const resolvedInsuranceFee = insuranceFeeAmount ?? businessRules.shippingInsuranceFee

  const categories = useMemo(
    () => groupShippingRatesByCategory(rates, isFreeShippingEligible),
    [rates, isFreeShippingEligible]
  )

  const activeCategoryId = selectedRate
    ? classifyShippingCategory(selectedRate)
    : (categories[0]?.id ?? null)

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === activeCategoryId) ?? categories[0] ?? null,
    [categories, activeCategoryId]
  )

  const activeCategoryLabel = activeCategoryId
    ? SHIPPING_CATEGORY_LABELS[activeCategoryId]
    : "Pilih Pengiriman"

  const effectiveFee = getEffectiveShippingFee(selectedRate, isFreeShippingEligible)
  const isFreeSelected = Boolean(selectedRate && effectiveFee === 0 && selectedRate.price > 0)
  const selectedIconUrl = selectedRate
    ? getCourierIconUrl(selectedRate.courier_code, branding.logoUrl)
    : null

  return (
    <div className="space-y-3">
      {(shippingMode === "mock" || isFreeShippingEligible) ? (
        <div className="flex flex-wrap items-center gap-2">
          {shippingMode === "mock" && (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200">
              Mode Simulasi Kurir
            </span>
          )}
          {isFreeShippingEligible && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D] border border-[#15803D]/20">
              Gratis Ongkir Reguler Aktif
            </span>
          )}
        </div>
      ) : null}

      {isLoadingRates && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#014EA2]" />
          <span>Menghitung ongkir...</span>
        </div>
      )}

      {!isLoadingRates && ratesError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DD0E1A]" />
          <span>{ratesError}</span>
        </div>
      )}

      {!isLoadingRates && !ratesError && rates.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3.5 text-xs sm:text-sm text-slate-600">
          {areaLabel
            ? "Tidak ada layanan kurir aktif yang tersedia untuk area ini."
            : "Pilih alamat tujuan terlebih dahulu untuk menampilkan pilihan kurir."}
        </div>
      )}

      {!isLoadingRates && rates.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {/* Row 1: Delivery Category (Click to open ShippingCategoryModal) */}
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left border-b border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="text-xs sm:text-sm font-bold text-[#01244D]">
              {activeCategoryLabel}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#014EA2]">
              <span>Ubah Pengiriman</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>

          {/* Row 2: Selected Courier within Active Category (Click to open ShippingMethodModal) */}
          <button
            type="button"
            onClick={() => setIsCourierModalOpen(true)}
            className="w-full px-3.5 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {selectedRate ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {selectedIconUrl ? (
                    <span className="h-8 w-10 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                      <span className="relative block w-full h-full">
                        <Image
                          src={selectedIconUrl}
                          alt={selectedRate.courier_name}
                          fill
                          unoptimized
                          sizes="40px"
                          className="object-contain"
                        />
                      </span>
                    </span>
                  ) : (
                    <span className="h-8 w-8 rounded-lg bg-[#EEF5FC] flex items-center justify-center shrink-0">
                      {selectedRate.is_instant ? (
                        <Zap className="h-4 w-4 text-[#048987]" />
                      ) : (
                        <Truck className="h-4 w-4 text-[#014EA2]" />
                      )}
                    </span>
                  )}

                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#01244D] truncate">
                      {selectedRate.courier_name} {selectedRate.service_name}{" "}
                      <span
                        className={`font-mono ${
                          isFreeSelected ? "text-[#15803D]" : "text-[#014EA2]"
                        }`}
                      >
                        {isFreeSelected ? "(GRATIS)" : `(${formatRupiah(selectedRate.price)})`}
                      </span>
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500">
                      Estimasi tiba {selectedRate.duration_text}
                      {activeCategory && activeCategory.rates.length > 1
                        ? ` • ${activeCategory.rates.length} kurir tersedia`
                        : ""}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
              </div>
            ) : (
              <p className="text-xs text-slate-500">Pilih layanan pengiriman</p>
            )}
          </button>

          {/* Row 3: Inline Shipping Insurance Checkbox */}
          <label className="flex cursor-pointer items-center justify-between gap-2.5 border-t border-slate-100 bg-slate-50/50 px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-2 min-w-0">
              <input
                type="checkbox"
                checked={insuranceEnabled}
                onChange={(e) => onToggleInsurance(e.target.checked)}
                className="h-4 w-4 shrink-0 rounded border-slate-300 accent-[#014EA2]"
              />
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#048987]" aria-hidden="true" />
              <span className="font-semibold text-[#01244D] truncate">
                {policies.shippingInsuranceTitle}
              </span>
            </span>
            <span className="font-mono font-bold tabular-nums text-[#01244D] shrink-0">
              +{formatRupiah(resolvedInsuranceFee)}
            </span>
          </label>
        </div>
      )}

      <ShippingCategoryModal
        open={isCategoryModalOpen}
        categories={categories}
        activeCategoryId={activeCategoryId}
        totalWeightGrams={totalWeightGrams}
        areaLabel={areaLabel}
        onSelectCategory={(group) => {
          if (group.rates[0]) {
            onSelectRate(group.rates[0])
          }
        }}
        onClose={() => setIsCategoryModalOpen(false)}
      />

      <ShippingMethodModal
        open={isCourierModalOpen}
        categoryLabel={activeCategory?.label}
        rates={activeCategory?.rates ?? rates}
        selectedRate={selectedRate}
        isFreeShippingEligible={isFreeShippingEligible}
        totalWeightGrams={totalWeightGrams}
        areaLabel={areaLabel}
        onSelectRate={onSelectRate}
        onClose={() => setIsCourierModalOpen(false)}
      />
    </div>
  )
}
