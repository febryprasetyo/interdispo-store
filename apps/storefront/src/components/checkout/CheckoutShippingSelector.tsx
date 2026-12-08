"use client"

import { AlertCircle, Clock, Loader2, ShieldCheck, Truck, Zap } from "lucide-react"
import type { ProviderMode } from "@interdispo/shared-types"
import type { BiteshipRateOption } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"
import { getCourierIconUrl } from "@/lib/couriers/courier-icons"
import { useStoreSettings } from "@/context/StoreSettingsContext"

export interface CheckoutShippingSelectorProps {
  rates: BiteshipRateOption[]
  selectedRate: BiteshipRateOption | null
  onSelectRate: (rate: BiteshipRateOption) => void
  insuranceEnabled: boolean
  onToggleInsurance: (enabled: boolean) => void
  isFreeShippingEligible: boolean
  areaLabel?: string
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
  insuranceFeeAmount,
  isLoadingRates = false,
  ratesError = null,
  shippingMode,
}: CheckoutShippingSelectorProps) {
  const { branding, businessRules, policies } = useStoreSettings()
  const resolvedInsuranceFee = insuranceFeeAmount ?? businessRules.shippingInsuranceFee

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          {areaLabel
            ? `Estimasi ongkir ke ${areaLabel}`
            : "Pilih kecamatan/kota tujuan terlebih dahulu untuk estimasi kurir."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {shippingMode === "mock" && (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200">
              Mode Simulasi Kurir
            </span>
          )}
          {isFreeShippingEligible && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#15803D] border border-[#15803D]/20">
              Gratis Ongkir Reguler Aktif
            </span>
          )}
        </div>
      </div>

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
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600">
          {areaLabel
            ? "Tidak ada layanan kurir aktif yang tersedia untuk area ini."
            : "Pilih kecamatan/kota tujuan pada langkah 2 untuk menampilkan pilihan kurir."}
        </div>
      )}

      {!isLoadingRates && rates.length > 0 && (
        <div
          role="radiogroup"
          aria-label="Pilihan Kurir Pengiriman"
          className="space-y-2.5"
        >
          {rates.map((rate) => {
            const rateKey = `${rate.courier_code}-${rate.courier_service_code}`
            const isSelected =
              selectedRate !== null &&
              selectedRate.courier_code === rate.courier_code &&
              selectedRate.courier_service_code === rate.courier_service_code
            const effectiveFee = getEffectiveShippingFee(
              rate,
              isFreeShippingEligible
            )
            const isFree = effectiveFee === 0 && rate.price > 0
            const courierIconUrl = getCourierIconUrl(rate.courier_code, branding.logoUrl)

            return (
              <button
                key={rateKey}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectRate(rate)}
                className={`w-full min-h-[60px] rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2] ${
                  isSelected
                    ? "border-[#014EA2] bg-[#EEF5FC]"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        isSelected
                          ? "border-[#014EA2] bg-[#014EA2]"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && (
                        <span className="h-2 w-2 rounded-full bg-white" />
                      )}
                    </span>

                    {courierIconUrl ? (
                      <span className="h-9 w-11 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                        <img
                          src={courierIconUrl}
                          alt={rate.courier_name}
                          className="w-full h-full object-contain"
                        />
                      </span>
                    ) : null}

                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#01244D]">
                          {!courierIconUrl &&
                            (rate.is_instant ? (
                              <Zap className="h-4 w-4 text-[#048987]" />
                            ) : (
                              <Truck className="h-4 w-4 text-[#014EA2]" />
                            ))}
                          {rate.courier_name} {rate.service_name}
                        </span>
                        {rate.is_instant && (
                          <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                            Instan
                          </span>
                        )}
                      </div>
                      <p className="flex items-center gap-1.5 text-xs text-slate-600">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        Estimasi tiba: {rate.duration_text}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right font-mono tabular-nums">
                    {isFree ? (
                      <div className="flex flex-col items-end">
                        <span className="text-xs text-slate-400 line-through">
                          {formatRupiah(rate.price)}
                        </span>
                        <span className="text-sm font-bold text-[#15803D]">
                          GRATIS
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm font-bold text-slate-900">
                        {formatRupiah(rate.price)}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* Medical Shipping Insurance */}
      <label
        className={`flex min-h-[56px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
          insuranceEnabled
            ? "border-[#048987] bg-[#F0FBFB]"
            : "border-slate-200 bg-[#F8FAFC] hover:border-slate-300"
        }`}
      >
        <input
          type="checkbox"
          checked={insuranceEnabled}
          onChange={(e) => onToggleInsurance(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 rounded border-slate-300 accent-[#014EA2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2]"
        />
        <div className="flex flex-1 flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#01244D]">
              <ShieldCheck className="h-4 w-4 text-[#048987]" />
              {policies.shippingInsuranceTitle}
            </span>
            <p className="text-xs text-slate-600">
              {policies.shippingInsuranceDescription}
            </p>
          </div>
          <span className="font-mono text-sm font-bold tabular-nums text-[#01244D]">
            +{formatRupiah(resolvedInsuranceFee)}
          </span>
        </div>
      </label>
    </div>
  )
}
