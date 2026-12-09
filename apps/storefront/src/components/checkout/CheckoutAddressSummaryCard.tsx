"use client"

import { useState } from "react"
import { AlertCircle, ChevronRight, FileText, MapPin, Pencil } from "lucide-react"
import type { UserAddress } from "@/context/AuthContext"
import type { BiteshipAreaOption, BiteshipRateOption } from "@/lib/api/types"
import type { CheckoutFormErrors } from "./checkout-constants"

export interface CheckoutAddressSummaryCardProps {
  selectedAddress: UserAddress | null
  customerName: string
  customerPhone: string
  customerEmail: string
  selectedArea: BiteshipAreaOption | null
  streetAddress: string
  postalCode: string
  orderNote: string
  isPinpointConfirmed: boolean
  selectedRate: BiteshipRateOption | null
  errors: CheckoutFormErrors
  onOpenAddressModal: () => void
  onOpenManualEdit: () => void
  onOrderNoteChange: (value: string) => void
  onOpenPinpointModal: () => void
}

/**
 * Compact Tokopedia-style shipping address summary for logged-in customers.
 */
export function CheckoutAddressSummaryCard({
  selectedAddress,
  customerName,
  customerPhone,
  selectedArea,
  streetAddress,
  postalCode,
  orderNote,
  isPinpointConfirmed,
  selectedRate,
  errors,
  onOpenAddressModal,
  onOpenManualEdit,
  onOrderNoteChange,
  onOpenPinpointModal,
}: CheckoutAddressSummaryCardProps) {
  const [isNoteOpen, setIsNoteOpen] = useState(Boolean(orderNote.trim()))

  const label = selectedAddress?.label || "Alamat Utama"
  const isDefault = Boolean(selectedAddress?.isDefault)
  const areaText = selectedArea
    ? `${selectedArea.district}, ${selectedArea.city}${postalCode ? ` ${postalCode}` : ""}`
    : [selectedAddress?.district, selectedAddress?.city, postalCode].filter(Boolean).join(", ")
  const fullAddressLine = [streetAddress, areaText].filter(Boolean).join(", ")

  const firstAddressError =
    errors.customerName ||
    errors.customerPhone ||
    errors.customerEmail ||
    errors.area ||
    errors.streetAddress ||
    errors.postalCode

  const needsInstantPinpoint = Boolean(selectedRate?.is_instant && !isPinpointConfirmed)

  return (
    <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      {/* Compact Address Row */}
      <button
        type="button"
        onClick={onOpenAddressModal}
        className="w-full text-left px-4 py-3.5 sm:px-5 sm:py-4 hover:bg-slate-50/80 transition-colors cursor-pointer"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500">
              Alamat pengiriman kamu
            </p>
            <div className="flex items-center gap-1.5 flex-wrap">
              <MapPin className="h-4 w-4 text-[#048987] shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-bold text-[#01244D] truncate">
                {selectedAddress
                  ? `${label} • ${customerName || "Penerima"}`
                  : "Belum ada alamat tersimpan"}
              </span>
              {isDefault ? (
                <span className="px-1.5 py-0.5 rounded bg-[#EEF5FC] text-[#014EA2] text-[10px] font-bold">
                  Utama
                </span>
              ) : !selectedAddress ? (
                <span className="px-2 py-0.5 rounded bg-[#014EA2] text-white text-[10px] font-bold">
                  + Tambah Alamat
                </span>
              ) : null}
            </div>
            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
              {fullAddressLine || "Pilih atau tambahkan alamat pengiriman"}
            </p>
            {customerPhone ? (
              <p className="font-mono text-[11px] text-slate-500">{customerPhone}</p>
            ) : null}
          </div>

          <ChevronRight className="h-5 w-5 text-slate-400 shrink-0" aria-hidden="true" />
        </div>
      </button>

      {/* Validation Alert if Profile/Address Incomplete */}
      {firstAddressError ? (
        <div className="mx-4 mb-3 flex items-center justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
          <span className="flex items-center gap-1.5 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#DD0E1A]" />
            <span className="truncate">{firstAddressError}</span>
          </span>
          <button
            type="button"
            onClick={onOpenManualEdit}
            className="shrink-0 font-bold text-[#014EA2] underline cursor-pointer"
          >
            Lengkapi
          </button>
        </div>
      ) : null}

      {/* Pinpoint Row (compact, emphasized when Instant courier selected) */}
      <div
        className={`border-t px-4 py-2.5 sm:px-5 flex items-center justify-between gap-2 text-xs ${
          needsInstantPinpoint
            ? "border-amber-200 bg-amber-50/70"
            : "border-slate-100 bg-slate-50/40"
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin
            className={`h-3.5 w-3.5 shrink-0 ${
              isPinpointConfirmed
                ? "text-[#048987]"
                : needsInstantPinpoint
                  ? "text-amber-600"
                  : "text-slate-400"
            }`}
          />
          <span
            className={`truncate font-semibold ${
              isPinpointConfirmed
                ? "text-[#048987]"
                : needsInstantPinpoint
                  ? "text-amber-800"
                  : "text-slate-600"
            }`}
          >
            {isPinpointConfirmed
              ? "Titik Pinpoint Sudah Sesuai"
              : needsInstantPinpoint
                ? "Wajib atur Pinpoint untuk Kurir Instan"
                : "Pinpoint GPS (opsional)"}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenPinpointModal}
            className="text-xs font-bold text-[#014EA2] hover:underline cursor-pointer"
          >
            {isPinpointConfirmed ? "Ubah Pinpoint" : "Atur Pinpoint"}
          </button>
          <button
            type="button"
            onClick={onOpenManualEdit}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#014EA2] cursor-pointer"
            title="Edit manual nama, email, atau alamat"
          >
            <Pencil className="h-3 w-3" />
            <span className="hidden sm:inline">Edit Manual</span>
          </button>
        </div>
      </div>

      {/* Collapsible Note Row ("Kasih Catatan >") */}
      <div className="border-t border-slate-100">
        {!isNoteOpen ? (
          <button
            type="button"
            onClick={() => setIsNoteOpen(true)}
            className="w-full px-4 py-3 sm:px-5 flex items-center justify-between gap-2 text-xs hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
              <FileText className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>Kasih Catatan</span>
            </span>
            <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </button>
        ) : (
          <div className="px-4 py-3 sm:px-5 space-y-1.5">
            <label
              htmlFor="checkout-compact-note"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <FileText className="h-3.5 w-3.5 text-[#014EA2]" aria-hidden="true" />
              Catatan Pengiriman (Opsional)
            </label>
            <input
              id="checkout-compact-note"
              type="text"
              value={orderNote}
              onChange={(e) => onOrderNoteChange(e.target.value)}
              placeholder="Mis. Titip di resepsionis / satpam klinik"
              className="w-full min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#014EA2]"
            />
          </div>
        )}
      </div>
    </section>
  )
}
