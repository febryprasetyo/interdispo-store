"use client"

import React, { useEffect, useState } from "react"
import { MapPin } from "lucide-react"
import type { UserAddress } from "@/context/AuthContext"
import type { BiteshipAreaOption } from "@/lib/api/types"
import { ModalDialog } from "@/components/ui"
import { CascadingAreaPicker } from "@/components/checkout/CascadingAreaPicker"
import { PinpointMapModal } from "@/components/checkout/PinpointMapModal"

export interface AddressFormValues {
  label: string
  recipientName: string
  phone: string
  addressLine: string
  areaId: string | null
  district: string
  city: string
  province: string
  postalCode: string
  pinpointNote: string | null
  latitude: number | null
  longitude: number | null
  isDefault: boolean
}

export interface AddressFormModalProps {
  open: boolean
  editingAddress: UserAddress | null
  defaultRecipientName: string
  defaultPhone: string
  defaultIsPrimary: boolean
  onClose: () => void
  onSubmit: (values: AddressFormValues) => Promise<{ success: boolean; error?: string }>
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
  const [selectedArea, setSelectedArea] = useState<BiteshipAreaOption | null>(null)
  const [pinpointNote, setPinpointNote] = useState("")
  const [latitude, setLatitude] = useState<number | null>(null)
  const [longitude, setLongitude] = useState<number | null>(null)
  const [isPinpointOpen, setIsPinpointOpen] = useState(false)
  const [isDefault, setIsDefault] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setFormError(null)
    if (editingAddress) {
      setLabel(editingAddress.label)
      setRecipientName(editingAddress.recipientName)
      setPhone(editingAddress.phone)
      setAddressLine(editingAddress.addressLine)
      setPinpointNote(editingAddress.pinpointNote ?? "")
      setLatitude(typeof editingAddress.latitude === "number" ? editingAddress.latitude : null)
      setLongitude(typeof editingAddress.longitude === "number" ? editingAddress.longitude : null)
      setIsDefault(editingAddress.isDefault)
      if (editingAddress.city && editingAddress.district && editingAddress.postalCode) {
        setSelectedArea({
          id: editingAddress.areaId ?? "",
          label: `${editingAddress.city} — ${editingAddress.district}`,
          province: editingAddress.province ?? "",
          city: editingAddress.city,
          district: editingAddress.district,
          postalCode: editingAddress.postalCode,
          latitude: editingAddress.latitude ?? undefined,
          longitude: editingAddress.longitude ?? undefined,
          instantAvailable: false,
        })
      } else {
        setSelectedArea(null)
      }
    } else {
      setLabel("")
      setRecipientName(defaultRecipientName)
      setPhone(defaultPhone)
      setAddressLine("")
      setSelectedArea(null)
      setPinpointNote("")
      setLatitude(null)
      setLongitude(null)
      setIsDefault(defaultIsPrimary)
    }
  }, [open, editingAddress, defaultRecipientName, defaultPhone, defaultIsPrimary])

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)

    if (!selectedArea || !selectedArea.city || !selectedArea.district || !selectedArea.postalCode) {
      setFormError("Pilih Provinsi, Kota/Kabupaten, Kecamatan, dan Kode Pos pengiriman.")
      return
    }

    setIsSubmitting(true)
    try {
      const res = await onSubmit({
        label: label.trim(),
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        addressLine: addressLine.trim(),
        areaId: selectedArea.id ? selectedArea.id : null,
        district: selectedArea.district,
        city: selectedArea.city,
        province: selectedArea.province ?? "",
        postalCode: selectedArea.postalCode,
        pinpointNote: pinpointNote.trim() || null,
        latitude,
        longitude,
        isDefault,
      })
      if (!res.success) {
        setFormError(res.error || "Gagal menyimpan alamat pengiriman.")
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={() => !isSubmitting && onClose()}
      title={editingAddress ? "Edit Alamat Pengiriman" : "Tambah Alamat Baru"}
      maxWidthClassName="max-w-xl"
    >
      <form onSubmit={handleFormSubmit} className="space-y-4">
        {formError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Label Alamat (Contoh: Rumah, Kantor, Klinik)
          </label>
          <input
            type="text"
            required
            disabled={isSubmitting}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Klinik Utama"
            className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Nama Penerima
            </label>
            <input
              type="text"
              required
              disabled={isSubmitting}
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Nomor WhatsApp / HP
            </label>
            <input
              type="tel"
              required
              disabled={isSubmitting}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2.5">
          <p className="text-xs font-bold text-[#01244D]">
            Wilayah &amp; Kode Pos Pengiriman
          </p>
          <CascadingAreaPicker
            key={editingAddress?.id ?? (open ? "new-open" : "new-closed")}
            selectedArea={selectedArea}
            onSelectArea={(area) => {
              setSelectedArea(area)
              if (area) setFormError(null)
            }}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Alamat Lengkap Jalan &amp; Nomor Bangunan
          </label>
          <textarea
            required
            rows={2}
            disabled={isSubmitting}
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="Nama jalan, nomor bangunan, RT/RW, lantai gedung"
            className="w-full p-2.5 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
          />
        </div>

        {/* GPS Pinpoint Picker */}
        <div
          className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
            latitude !== null && longitude !== null
              ? "border-[#048987] bg-[#F0FBFB]"
              : "border-slate-200 bg-[#F8FAFC]"
          }`}
        >
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5">
              <MapPin
                className={`w-4 h-4 shrink-0 ${
                  latitude !== null && longitude !== null ? "text-[#048987]" : "text-[#014EA2]"
                }`}
              />
              <span className="text-xs font-bold text-[#01244D]">
                Titik Pinpoint GPS
              </span>
              {latitude !== null && longitude !== null ? (
                <span className="px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#15803D] text-[10px] font-bold">
                  Sudah Pinpoint
                </span>
              ) : null}
            </div>
            <p className="text-[11px] text-slate-600">
              {latitude !== null && longitude !== null
                ? `Koordinat tersimpan (${latitude.toFixed(5)}, ${longitude.toFixed(5)}) — otomatis dipakai saat checkout.`
                : "Simpan titik GPS agar tidak perlu pin ulang saat checkout."}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setIsPinpointOpen(true)}
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#014EA2] hover:bg-[#01244D] px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <MapPin className="w-3.5 h-3.5" />
            {latitude !== null && longitude !== null ? "Ubah Pinpoint" : "Atur Pinpoint"}
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Catatan Kurir / Patokan Lokasi (Opsional)
          </label>
          <input
            type="text"
            disabled={isSubmitting}
            value={pinpointNote}
            onChange={(e) => setPinpointNote(e.target.value)}
            placeholder="Mis. Sebelah Apotek Sehat, titip di resepsionis"
            className="w-full min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
          />
        </div>

        <div className="pt-1">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              disabled={isSubmitting}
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
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? "Menyimpan..." : "Simpan Alamat"}
          </button>
        </div>
      </form>
      <PinpointMapModal
        open={isPinpointOpen}
        selectedArea={
          selectedArea
            ? {
                ...selectedArea,
                latitude: latitude ?? selectedArea.latitude,
                longitude: longitude ?? selectedArea.longitude,
              }
            : null
        }
        pinpointNote={pinpointNote}
        onPinpointNoteChange={setPinpointNote}
        onClose={() => setIsPinpointOpen(false)}
        onConfirm={(lat, lng) => {
          setLatitude(lat)
          setLongitude(lng)
          setIsPinpointOpen(false)
        }}
      />
    </ModalDialog>
  )
}
