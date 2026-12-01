"use client"

import { MapPin, Plus } from "lucide-react"
import type { UserAddress } from "@/context/AuthContext"
import { EmptyStateCard, StatusBadge } from "@/components/ui"

export interface AddressBookTabProps {
  addresses: UserAddress[]
  onAddNew: () => void
  onEdit: (addr: UserAddress) => void
  onDelete: (id: string) => void
  onSetDefault: (id: string) => void
}

export function AddressBookTab({
  addresses,
  onAddNew,
  onEdit,
  onDelete,
  onSetDefault,
}: AddressBookTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-[#01244D]">Daftar Alamat Pengiriman</h2>
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Alamat Baru</span>
        </button>
      </div>

      {addresses.length === 0 ? (
        <EmptyStateCard
          icon={<MapPin className="w-7 h-7" />}
          title="Belum Ada Alamat Tersimpan"
          description="Tambahkan alamat rumah, klinik, atau kantor Anda untuk mempercepat proses checkout."
          actions={
            <button
              type="button"
              onClick={onAddNew}
              className="px-5 py-2.5 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Tambah Alamat Baru
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`bg-white border rounded-xl p-5 shadow-xs flex flex-col justify-between ${
                addr.isDefault
                  ? "border-[#014EA2] ring-1 ring-[#014EA2]/20"
                  : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-[#01244D]">
                    {addr.label}
                  </span>
                  {addr.isDefault && (
                    <StatusBadge tone="info" size="sm">
                      Utama
                    </StatusBadge>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-800">{addr.recipientName}</p>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{addr.phone}</p>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  {addr.addressLine}, {addr.district}, {addr.city}, {addr.postalCode}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onEdit(addr)}
                    className="font-bold text-[#014EA2] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => onDelete(addr.id)}
                      className="text-red-600 hover:underline cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => onSetDefault(addr.id)}
                    className="font-bold text-slate-500 hover:text-[#014EA2] cursor-pointer"
                  >
                    Jadikan Utama
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
