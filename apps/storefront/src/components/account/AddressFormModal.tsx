"use client"

import React, { useEffect, useState } from "react"
import type { UserAddress } from "@/context/AuthContext"
import { ModalDialog } from "@/components/ui"

export interface AddressFormValues {
  label: string
  recipientName: string
  phone: string
  addressLine: string
  district: string
  city: string
  province: string
  postalCode: string
  isDefault: boolean
}

export interface AddressFormModalProps {
  open: boolean
  editingAddress: UserAddress | null
  defaultRecipientName: string
  defaultPhone: string
  defaultIsPrimary: boolean
  onClose: () => void
  onSubmit: (values: AddressFormValues) => void
}

export function AddressFormModal({
  open,
  editingAddress,
  defaultRecipientName,
  defaultPhone,
  defaultIsPrimary,
  onClose,
  onSubmit,
}: AddressFormModalProps) {
  const [label, setLabel] = useState("")
  const [recipientName, setRecipientName] = useState("")
  const [phone, setPhone] = useState("")
  const [addressLine, setAddressLine] = useState("")
  const [district, setDistrict] = useState("")
  const [city, setCity] = useState("")
  const [province, setProvince] = useState("")
  const [postalCode, setPostalCode] = useState("")
  const [isDefault, setIsDefault] = useState(false)

  useEffect(() => {
    if (!open) return
    if (editingAddress) {
      setLabel(editingAddress.label)
      setRecipientName(editingAddress.recipientName)
      setPhone(editingAddress.phone)
      setAddressLine(editingAddress.addressLine)
      setDistrict(editingAddress.district)
      setCity(editingAddress.city)
      setProvince(editingAddress.province ?? "")
      setPostalCode(editingAddress.postalCode)
      setIsDefault(editingAddress.isDefault)
    } else {
      setLabel("")
      setRecipientName(defaultRecipientName)
      setPhone(defaultPhone)
      setAddressLine("")
      setDistrict("")
      setCity("")
      setProvince("")
      setPostalCode("")
      setIsDefault(defaultIsPrimary)
    }
  }, [open, editingAddress, defaultRecipientName, defaultPhone, defaultIsPrimary])

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit({
      label,
      recipientName,
      phone,
      addressLine,
      district,
      city,
      province,
      postalCode,
      isDefault,
    })
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingAddress ? "Edit Alamat Pengiriman" : "Tambah Alamat Baru"}
      maxWidthClassName="max-w-lg"
    >
      <form onSubmit={handleFormSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Label Alamat (Contoh: Rumah, Kantor, Apotek)
          </label>
          <input
            type="text"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Klinik Utama"
            className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Nama Penerima
            </label>
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Nomor WhatsApp / HP
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Alamat Lengkap &amp; Patokan
          </label>
          <textarea
            required
            rows={2}
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="Nama jalan, nomor bangunan, RT/RW, lantai gedung"
            className="w-full p-2.5 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Provinsi
          </label>
          <input
            type="text"
            required
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            placeholder="Nama provinsi"
            className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Kecamatan
            </label>
            <input
              type="text"
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Cakung"
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Kota / Kab
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Jakarta Timur"
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Kode Pos
            </label>
            <input
              type="text"
              required
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="13920"
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="w-4 h-4 rounded text-[#014EA2] focus:ring-[#014EA2]"
            />
            <span>Jadikan sebagai alamat pengiriman utama</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Simpan Alamat
          </button>
        </div>
      </form>
    </ModalDialog>
  )
}
