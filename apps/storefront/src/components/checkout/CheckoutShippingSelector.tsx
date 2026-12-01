"use client"

import { Clock, ShieldCheck, Truck, Zap } from "lucide-react"
import type { BiteshipRateOption } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"

export const SHIPPING_INSURANCE_FEE = 3500
export const FREE_SHIPPING_THRESHOLD = 250000

export interface CheckoutShippingSelectorProps {
  rates: BiteshipRateOption[]
  selectedRate: BiteshipRateOption | null
  onSelectRate: (rate: BiteshipRateOption) => void
  insuranceEnabled: boolean
  onToggleInsurance: (enabled: boolean) => void
  isFreeShippingEligible: boolean
  areaLabel?: string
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
}: CheckoutShippingSelectorProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          {areaLabel
            ? `Estimasi ongkir ke ${areaLabel}`
            : "Pilih kecamatan/kota tujuan terlebih dahulu untuk estimasi kurir."}
        </p>
        {isFreeShippingEligible && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#15803D] border border-[#15803D]/20">
            Gratis Ongkir Reguler Aktif
          </span>
        )}
      </div>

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
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                      isSelected
                        ? "border-[#014EA2] bg-[#014EA2]"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isSelected && (
                      <span className="h-2 w-2 rounded-full bg-white" />
                    )}
                  </span>

                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#01244D]">
                        {rate.is_instant ? (
                          <Zap className="h-4 w-4 text-[#048987]" />
                        ) : (
                          <Truck className="h-4 w-4 text-[#014EA2]" />
                        )}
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
              Asuransi Pengiriman Produk Medis
            </span>
            <p className="text-xs text-slate-600">
              Proteksi penuh 100% terhadap kerusakan kemasan steril atau kehilangan selama perjalanan kurir.
            </p>
          </div>
          <span className="font-mono text-sm font-bold tabular-nums text-[#01244D]">
            +{formatRupiah(SHIPPING_INSURANCE_FEE)}
          </span>
        </div>
      </label>
    </div>
  )
}
