"use client"

import { Check, Package, Truck, X, Zap } from "lucide-react"
import type { BiteshipRateOption } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"
import { getCourierIconUrl } from "@/lib/couriers/courier-icons"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { getEffectiveShippingFee } from "./CheckoutShippingSelector"

export interface ShippingMethodModalProps {
  open: boolean
  categoryLabel?: string
  rates: BiteshipRateOption[]
  selectedRate: BiteshipRateOption | null
  isFreeShippingEligible: boolean
  totalWeightGrams?: number
  areaLabel?: string
  onSelectRate: (rate: BiteshipRateOption) => void
  onClose: () => void
}

/**
 * Tokopedia-style Step 2 shipping modal: pick a specific courier inside the chosen category.
 */
export function ShippingMethodModal({
  open,
  categoryLabel,
  rates,
  selectedRate,
  isFreeShippingEligible,
  totalWeightGrams,
  areaLabel,
  onSelectRate,
  onClose,
}: ShippingMethodModalProps) {
  const { branding } = useStoreSettings()
  if (!open) return null

  const weightKgText =
    typeof totalWeightGrams === "number" && totalWeightGrams > 0
      ? `${(totalWeightGrams / 1000).toFixed(1)} kg`
      : null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Metode Pengiriman"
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
          <h2 className="text-base font-bold text-[#01244D]">
            {categoryLabel ? `Pilih Kurir • ${categoryLabel}` : "Metode Pengiriman"}
          </h2>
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
          aria-label="Pilihan Kurir Pengiriman"
          className="flex-1 overflow-y-auto divide-y divide-slate-100 px-4 py-1"
        >
          {rates.map((rate) => {
            const rateKey = `${rate.courier_code}-${rate.courier_service_code}`
            const isSelected =
              selectedRate !== null &&
              selectedRate.courier_code === rate.courier_code &&
              selectedRate.courier_service_code === rate.courier_service_code
            const effectiveFee = getEffectiveShippingFee(rate, isFreeShippingEligible)
            const isFree = effectiveFee === 0 && rate.price > 0
            const courierIconUrl = getCourierIconUrl(rate.courier_code, branding.logoUrl)

            return (
              <button
                key={rateKey}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  onSelectRate(rate)
                  onClose()
                }}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {courierIconUrl ? (
                    <span className="h-8 w-10 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                      <img
                        src={courierIconUrl}
                        alt={rate.courier_name}
                        className="w-full h-full object-contain"
                      />
                    </span>
                  ) : (
                    <span className="h-8 w-8 rounded-lg bg-[#EEF5FC] flex items-center justify-center shrink-0">
                      {rate.is_instant ? (
                        <Zap className="h-4 w-4 text-[#048987]" />
                      ) : (
                        <Truck className="h-4 w-4 text-[#014EA2]" />
                      )}
                    </span>
                  )}

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-[#01244D]">
                        {rate.courier_name} {rate.service_name}
                      </span>
                      <span className="font-mono text-xs font-bold tabular-nums text-[#014EA2]">
                        {isFree ? (
                          <span className="text-[#15803D]">(GRATIS)</span>
                        ) : (
                          `(${formatRupiah(rate.price)})`
                        )}
                      </span>
                      {rate.is_instant ? (
                        <span className="rounded-full bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-bold text-[#15803D]">
                          Instan
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-500">
                      Estimasi tiba {rate.duration_text}
                    </p>
                  </div>
                </div>

                {isSelected ? (
                  <Check className="h-5 w-5 text-[#048987] shrink-0" aria-hidden="true" />
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
