"use client"

import { useState } from "react"
import { AlertCircle, ChevronRight, ShieldCheck, Truck, Zap } from "lucide-react"
import { Skeleton, SkeletonRegion } from "@/components/ui"
import type { ProviderMode } from "@interdispo/shared-types"
import type { BiteshipRateOption } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"
import { getCourierIconUrl } from "@/lib/couriers/courier-icons"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { ShippingMethodModal } from "./ShippingMethodModal"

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
  const [isModalOpen, setIsModalOpen] = useState(false)
  const resolvedInsuranceFee = insuranceFeeAmount ?? businessRules.shippingInsuranceFee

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
        <SkeletonRegion
          label="Menghitung ongkir"
          className="block rounded-xl border border-slate-200 bg-white px-3.5 py-3"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-24" tone="soft" />
          </div>
          <div className="pt-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <Skeleton className="h-8 w-10 rounded-lg" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3 w-24" tone="soft" />
              </div>
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        </SkeletonRegion>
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
          {/* Compact Selected Courier Row (Click to open Metode Pengiriman modal) */}
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-full px-3.5 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-[#01244D]">
                {selectedRate?.is_instant ? "Instan / Same Day" : "Reguler / Ekonomi"}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#014EA2]">
                <span>Ganti Kurir ({rates.length})</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            {selectedRate ? (
              <div className="pt-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {selectedIconUrl ? (
                    <span className="h-8 w-10 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                      <img
                        src={selectedIconUrl}
                        alt={selectedRate.courier_name}
                        className="w-full h-full object-contain"
                      />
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
                      <span className="font-mono text-[#014EA2]">
                        {isFreeSelected ? "(GRATIS)" : `(${formatRupiah(selectedRate.price)})`}
                      </span>
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500">
                      Estimasi tiba {selectedRate.duration_text}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
              </div>
            ) : (
              <p className="pt-2 text-xs text-slate-500">Pilih layanan pengiriman</p>
            )}
          </button>

          {/* Inline Shipping Insurance Checkbox */}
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

      <ShippingMethodModal
        open={isModalOpen}
        rates={rates}
        selectedRate={selectedRate}
        isFreeShippingEligible={isFreeShippingEligible}
        totalWeightGrams={totalWeightGrams}
        areaLabel={areaLabel}
        onSelectRate={onSelectRate}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  )
}
