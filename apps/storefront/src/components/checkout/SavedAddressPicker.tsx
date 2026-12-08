"use client"

import Link from "next/link"
import { CheckCircle2, MapPin, Plus } from "lucide-react"
import type { UserAddress } from "@/context/AuthContext"

export interface SavedAddressPickerProps {
  addresses: UserAddress[]
  selectedAddressId: string | null
  onSelectAddress: (addressId: string | null) => void
}

/**
 * Displays saved customer addresses on /checkout with option to enter a new address.
 */
export function SavedAddressPicker({
  addresses,
  selectedAddressId,
  onSelectAddress,
}: SavedAddressPickerProps) {
  if (addresses.length === 0) return null

  return (
    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#014EA2]" />
          <p className="text-xs font-bold uppercase tracking-wide text-[#01244D]">
            Pilih Alamat Tersimpan
          </p>
        </div>
        <Link
          href="/akun?tab=alamat"
          className="text-[11px] font-bold text-[#014EA2] hover:underline"
        >
          Kelola Alamat
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {addresses.map((addr) => {
          const isSelected = selectedAddressId === addr.id
          const summaryParts = [
            addr.addressLine,
            addr.district,
            addr.city,
            addr.postalCode,
          ].filter(Boolean)

          return (
            <button
              key={addr.id}
              type="button"
              onClick={() => onSelectAddress(addr.id)}
              className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                isSelected
                  ? "border-[#014EA2] bg-[#EEF5FC] ring-1 ring-[#014EA2]"
                  : "border-slate-200 bg-white hover:border-[#014EA2]/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-bold text-[#01244D] truncate">
                    {addr.label}
                  </span>
                  {addr.isDefault && (
                    <span className="px-1.5 py-0.5 rounded bg-[#014EA2] text-white text-[10px] font-bold shrink-0">
                      Utama
                    </span>
                  )}
                </div>
                {isSelected && (
                  <CheckCircle2 className="w-4 h-4 text-[#014EA2] shrink-0" />
                )}
              </div>
              <p className="text-[11px] font-semibold text-slate-800 truncate">
                {addr.recipientName} &bull; <span className="font-mono">{addr.phone}</span>
              </p>
              <p className="text-[11px] text-slate-600 mt-1 line-clamp-2 leading-snug">
                {summaryParts.join(", ")}
              </p>
            </button>
          )
        })}

        <button
          type="button"
          onClick={() => onSelectAddress(null)}
          className={`text-left rounded-lg border border-dashed p-3 transition-colors cursor-pointer flex items-center gap-2.5 ${
            selectedAddressId === null
              ? "border-[#014EA2] bg-[#EEF5FC] ring-1 ring-[#014EA2] text-[#01244D]"
              : "border-slate-300 bg-white text-slate-700 hover:border-[#014EA2]/60 hover:text-[#014EA2]"
          }`}
        >
          <div className="w-7 h-7 rounded-full bg-slate-100 text-[#014EA2] flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold">Gunakan Alamat Baru</p>
            <p className="text-[11px] text-slate-500">
              Isi tujuan pengiriman baru secara manual
            </p>
          </div>
        </button>
      </div>
    </div>
  )
}
