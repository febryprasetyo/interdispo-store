"use client"

import { MapPin, Search } from "lucide-react"
import type { BiteshipAreaOption, BiteshipRateOption } from "@/lib/api/types"
import type { CheckoutFormErrors } from "./useCheckoutForm"

export interface ShippingAddressSectionProps {
  allAreas: BiteshipAreaOption[]
  filteredAreas: BiteshipAreaOption[]
  areaQuery: string
  selectedArea: BiteshipAreaOption
  isAreaDropdownOpen: boolean
  streetAddress: string
  postalCode: string
  orderNote: string
  pinpointNote: string
  isPinpointConfirmed: boolean
  selectedRate?: BiteshipRateOption
  errors: CheckoutFormErrors
  onAreaFocus: () => void
  onAreaQueryChange: (value: string) => void
  onSelectArea: (area: BiteshipAreaOption) => void
  onStreetAddressChange: (value: string) => void
  onPostalCodeChange: (value: string) => void
  onOrderNoteChange: (value: string) => void
  onOpenPinpointModal: () => void
}

/**
 * Step 2 checkout section: Biteship area autocomplete, street address, postal code, and GPS pinpoint card.
 */
export function ShippingAddressSection({
  allAreas,
  filteredAreas,
  areaQuery,
  selectedArea,
  isAreaDropdownOpen,
  streetAddress,
  postalCode,
  orderNote,
  pinpointNote,
  isPinpointConfirmed,
  selectedRate,
  errors,
  onAreaFocus,
  onAreaQueryChange,
  onSelectArea,
  onStreetAddressChange,
  onPostalCodeChange,
  onOrderNoteChange,
  onOpenPinpointModal,
}: ShippingAddressSectionProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#014EA2] font-mono text-xs font-bold text-white">
          2
        </span>
        <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[#01244D]">
          <MapPin className="h-4 w-4 text-[#014EA2]" />
          Alamat Pengiriman
        </h2>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <label
            htmlFor="checkout-area"
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            Kecamatan / Kota Tujuan <span className="text-[#DD0E1A]">*</span>
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="checkout-area"
              type="text"
              value={areaQuery}
              onFocus={onAreaFocus}
              onChange={(e) => onAreaQueryChange(e.target.value)}
              placeholder="Cari Jakarta Selatan, Bandung, Surabaya..."
              aria-autocomplete="list"
              aria-expanded={isAreaDropdownOpen}
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#014EA2]"
            />
          </div>

          {isAreaDropdownOpen && (
            <div className="absolute z-20 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
              {filteredAreas.length === 0 ? (
                <p className="px-4 py-3 text-xs text-slate-500">
                  Area tidak ditemukan. Pilih dari kota populer: Jakarta Selatan, Bandung, Surabaya, Tangerang, Bekasi, Semarang, Yogyakarta.
                </p>
              ) : (
                filteredAreas.map((area) => {
                  const isCurrent = selectedArea.id === area.id
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => onSelectArea(area)}
                      className={`flex min-h-[44px] w-full items-center justify-between px-4 py-2 text-left text-sm transition-colors ${
                        isCurrent
                          ? "bg-[#EEF5FC] font-bold text-[#014EA2]"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>
                        {area.city} — {area.district},{" "}
                        <span className="text-slate-500 font-normal">
                          {area.province}
                        </span>
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {area.postalCode}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          )}

          <div className="mt-2 flex flex-wrap gap-1.5">
            {allAreas.slice(0, 6).map((area) => (
              <button
                key={area.id}
                type="button"
                onClick={() => onSelectArea(area)}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selectedArea.id === area.id
                    ? "bg-[#014EA2] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-[#EEF5FC] hover:text-[#014EA2]"
                }`}
              >
                {area.city}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="checkout-address"
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            Alamat Lengkap &amp; Patokan <span className="text-[#DD0E1A]">*</span>
          </label>
          <textarea
            id="checkout-address"
            rows={3}
            required
            value={streetAddress}
            onChange={(e) => onStreetAddressChange(e.target.value)}
            placeholder="Nama jalan, nomor rumah/klinik, RT/RW, patokan terdekat..."
            aria-invalid={Boolean(errors.streetAddress)}
            aria-describedby={
              errors.streetAddress ? "checkout-address-err" : undefined
            }
            className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#014EA2] ${
              errors.streetAddress
                ? "border-[#DD0E1A] bg-red-50/40"
                : "border-slate-300 bg-white"
            }`}
          />
          {errors.streetAddress && (
            <p
              id="checkout-address-err"
              className="mt-1 text-xs font-medium text-[#DD0E1A]"
            >
              {errors.streetAddress}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="checkout-postal"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Kode Pos <span className="text-[#DD0E1A]">*</span>
            </label>
            <input
              id="checkout-postal"
              type="text"
              inputMode="numeric"
              maxLength={5}
              required
              value={postalCode}
              onChange={(e) =>
                onPostalCodeChange(e.target.value.replace(/\D/g, ""))
              }
              aria-invalid={Boolean(errors.postalCode)}
              aria-describedby={
                errors.postalCode ? "checkout-postal-err" : undefined
              }
              className={`min-h-[44px] w-full rounded-lg border px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#014EA2] ${
                errors.postalCode
                  ? "border-[#DD0E1A] bg-red-50/40"
                  : "border-slate-300 bg-white"
              }`}
            />
            {errors.postalCode && (
              <p
                id="checkout-postal-err"
                className="mt-1 text-xs font-medium text-[#DD0E1A]"
              >
                {errors.postalCode}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="checkout-note"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Catatan Pengiriman (Opsional)
            </label>
            <input
              id="checkout-note"
              type="text"
              value={orderNote}
              onChange={(e) => onOrderNoteChange(e.target.value)}
              placeholder="Mis. Titip di resepsionis / satpam klinik"
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#014EA2]"
            />
          </div>
        </div>

        <div
          className={`rounded-xl border p-4 transition-colors ${
            selectedRate?.is_instant
              ? isPinpointConfirmed
                ? "border-[#048987] bg-[#F0FBFB]"
                : "border-amber-300 bg-amber-50/50"
              : "border-slate-200 bg-[#F8FAFC]"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MapPin
                  className={`h-4 w-4 ${
                    selectedRate?.is_instant
                      ? isPinpointConfirmed
                        ? "text-[#048987]"
                        : "text-amber-600"
                      : "text-[#014EA2]"
                  }`}
                />
                <span className="text-xs font-bold text-[#01244D]">
                  Titik Pinpoint Koordinat (GPS)
                </span>
                {selectedRate?.is_instant && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Wajib untuk Kurir Instan
                  </span>
                )}
                {isPinpointConfirmed && (
                  <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                    Sudah Sesuai
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                {isPinpointConfirmed
                  ? `Titik koordinat (${selectedArea.latitude ?? -6.2425}, ${selectedArea.longitude ?? 106.7978}) telah terpasang akurat untuk driver kurir.`
                  : "Kurir instan Gojek & Grab memerlukan titik maps agar driver langsung menuju pintu masuk tujuan tanpa tersasar."}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenPinpointModal}
              className={`inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                isPinpointConfirmed
                  ? "border border-[#048987] bg-white text-[#048987] hover:bg-[#F0FBFB]"
                  : "bg-[#014EA2] text-white hover:bg-[#01244D]"
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              {isPinpointConfirmed ? "Ubah Titik Lokasi" : "Tentukan Titik di Peta"}
            </button>
          </div>

          {pinpointNote && (
            <div className="mt-2.5 pt-2 border-t border-slate-200 text-xs text-slate-600 flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">Detail Patokan:</span>
              <span>{pinpointNote}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
