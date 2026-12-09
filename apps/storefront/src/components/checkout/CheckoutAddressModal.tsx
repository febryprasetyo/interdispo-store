"use client"

import { useEffect, useMemo, useState } from "react"
import { Check, MapPin, Plus, Search, X } from "lucide-react"
import { useAuth, type UserAddress } from "@/context/AuthContext"
import { AddressFormModal, type AddressFormValues } from "@/components/account/AddressFormModal"

export interface CheckoutAddressModalProps {
  open: boolean
  addresses: UserAddress[]
  selectedAddressId: string | null
  defaultRecipientName: string
  defaultPhone: string
  onClose: () => void
  onConfirmSelect: (addressId: string) => void
}

/**
 * Tokopedia-style "Detail Alamat" selector modal with search, add new address, and edit existing address.
 */
export function CheckoutAddressModal({
  open,
  addresses,
  selectedAddressId,
  defaultRecipientName,
  defaultPhone,
  onClose,
  onConfirmSelect,
}: CheckoutAddressModalProps) {
  const { addAddress, updateAddress } = useAuth()
  const [searchQuery, setSearchQuery] = useState("")
  const [pendingId, setPendingId] = useState<string | null>(selectedAddressId)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(null)
  const [pendingSelectNewest, setPendingSelectNewest] = useState(false)

  useEffect(() => {
    if (open) {
      setPendingId(selectedAddressId ?? addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? null)
      setSearchQuery("")
    }
  }, [open, selectedAddressId, addresses])

  // Auto-select newly added address once AuthContext refreshes addresses
  useEffect(() => {
    if (!pendingSelectNewest || addresses.length === 0) return
    const newest = addresses[addresses.length - 1]
    if (newest) {
      setPendingId(newest.id)
      onConfirmSelect(newest.id)
    }
    setPendingSelectNewest(false)
  }, [pendingSelectNewest, addresses, onConfirmSelect])

  const filteredAddresses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return addresses
    return addresses.filter((addr) =>
      [addr.label, addr.recipientName, addr.phone, addr.addressLine, addr.district, addr.city, addr.postalCode]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    )
  }, [addresses, searchQuery])

  async function handleSaveAddress(
    values: AddressFormValues
  ): Promise<{ success: boolean; error?: string }> {
    const res = editingAddress
      ? await updateAddress(editingAddress.id, values)
      : await addAddress(values)

    if (res.success) {
      const editedId = editingAddress?.id
      setIsFormOpen(false)
      setEditingAddress(null)
      if (editedId) {
        setPendingId(editedId)
        onConfirmSelect(editedId)
      } else {
        setPendingSelectNewest(true)
      }
    }
    return res
  }

  if (!open && !isFormOpen) return null

  return (
    <>
      {open && !isFormOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Detail Alamat"
          onClick={onClose}
        >
          <div
            className="w-full sm:max-w-lg max-h-[88dvh] bg-white rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup"
                  className="p-1.5 -ml-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
                <h2 className="text-base font-bold text-[#01244D]">Detail Alamat</h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingAddress(null)
                  setIsFormOpen(true)
                }}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#048987] hover:text-[#014EA2] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Tambah Alamat
              </button>
            </div>

            {/* Search Input */}
            <div className="px-4 py-3 border-b border-slate-100 shrink-0">
              <div className="relative flex items-center">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari Alamat"
                  className="w-full min-h-[38px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#014EA2]"
                />
              </div>
            </div>

            {/* Address List */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {filteredAddresses.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700">
                    {addresses.length === 0
                      ? "Belum ada alamat tersimpan"
                      : "Alamat tidak ditemukan"}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAddress(null)
                      setIsFormOpen(true)
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#014EA2] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah Alamat Baru
                  </button>
                </div>
              ) : (
                filteredAddresses.map((addr) => {
                  const isSelected = pendingId === addr.id
                  const hasPinpoint =
                    typeof addr.latitude === "number" && typeof addr.longitude === "number"
                  return (
                    <div
                      key={addr.id}
                      onClick={() => setPendingId(addr.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          setPendingId(addr.id)
                        }
                      }}
                      className={`rounded-xl border p-3.5 transition-colors cursor-pointer ${
                        isSelected
                          ? "border-[#048987] bg-[#F0FBFB]"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-[#01244D]">
                              {addr.label}
                            </span>
                            {addr.isDefault ? (
                              <span className="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 text-[10px] font-bold">
                                Utama
                              </span>
                            ) : null}
                          </div>
                          <p className="text-sm font-bold text-slate-900">
                            {addr.recipientName}
                          </p>
                          <p className="font-mono text-xs text-slate-600">{addr.phone}</p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {addr.addressLine}
                            {addr.district || addr.city
                              ? `, ${[addr.district, addr.city, addr.province, addr.postalCode]
                                  .filter(Boolean)
                                  .join(", ")}`
                              : ""}
                          </p>
                          <div
                            className={`pt-1 flex items-center gap-1.5 text-xs font-semibold ${
                              hasPinpoint ? "text-[#048987]" : "text-amber-700"
                            }`}
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            <span>{hasPinpoint ? "Sudah Pinpoint" : "Belum Pinpoint"}</span>
                          </div>
                        </div>

                        {isSelected ? (
                          <span className="h-6 w-6 rounded-full bg-[#048987] text-white flex items-center justify-center shrink-0">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingAddress(addr)
                          setIsFormOpen(true)
                        }}
                        className="mt-3 w-full min-h-[36px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        Ubah Alamat
                      </button>
                    </div>
                  )
                })
              )}
            </div>

            {/* Footer CTA */}
            <div className="px-4 py-3 border-t border-slate-200 bg-white shrink-0">
              <button
                type="button"
                disabled={!pendingId}
                onClick={() => {
                  if (pendingId) {
                    onConfirmSelect(pendingId)
                    onClose()
                  }
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#014EA2] hover:bg-[#01244D] disabled:bg-slate-300 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Pilih Alamat
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <AddressFormModal
        open={isFormOpen}
        editingAddress={editingAddress}
        defaultRecipientName={defaultRecipientName}
        defaultPhone={defaultPhone}
        defaultIsPrimary={addresses.length === 0}
        onClose={() => {
          setIsFormOpen(false)
          setEditingAddress(null)
        }}
        onSubmit={handleSaveAddress}
      />
    </>
  )
}
