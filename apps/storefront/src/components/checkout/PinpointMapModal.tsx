"use client"

import { useEffect, useState } from "react"
import { MapPin } from "lucide-react"
import { ModalDialog } from "@/components/ui"
import type { BiteshipAreaOption } from "@/lib/api/types"
import { LeafletMapPicker } from "./LeafletMapPicker"

export interface PinpointMapModalProps {
  open: boolean
  selectedArea: BiteshipAreaOption | null
  pinpointNote: string
  onPinpointNoteChange: (value: string) => void
  onClose: () => void
  onConfirm: (lat: number, lng: number) => void
}

const DEFAULT_LAT = -6.2425
const DEFAULT_LNG = 106.7978

/**
 * Interactive pinpoint location modal styled with center-fixed map pin,
 * location summary card, helper notice, and full-width confirmation button.
 */
export function PinpointMapModal({
  open,
  selectedArea,
  pinpointNote,
  onPinpointNoteChange,
  onClose,
  onConfirm,
}: PinpointMapModalProps) {
  const [draftLat, setDraftLat] = useState(
    selectedArea?.latitude ?? DEFAULT_LAT
  )
  const [draftLng, setDraftLng] = useState(
    selectedArea?.longitude ?? DEFAULT_LNG
  )

  useEffect(() => {
    if (!open) return
    setDraftLat(selectedArea?.latitude ?? DEFAULT_LAT)
    setDraftLng(selectedArea?.longitude ?? DEFAULT_LNG)
  }, [open, selectedArea])

  const areaLabel = selectedArea
    ? `${selectedArea.district}, ${selectedArea.city}`
    : undefined

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Tentukan Titik Lokasi"
      headerVariant="light"
      maxWidthClassName="max-w-xl"
      icon={<MapPin className="h-5 w-5 text-[#048987]" />}
      bodyClassName="p-5 space-y-3.5"
      footer={
        <button
          type="button"
          onClick={() => onConfirm(draftLat, draftLng)}
          className="w-full rounded-xl bg-[#048987] py-3 text-sm font-bold text-white hover:bg-[#03706e] transition-colors"
        >
          Pilih Lokasi Ini
        </button>
      }
    >
      {open && (
        <LeafletMapPicker
          lat={draftLat}
          lng={draftLng}
          areaLabel={areaLabel}
          onChange={(nextLat, nextLng) => {
            setDraftLat(nextLat)
            setDraftLng(nextLng)
          }}
        />
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-xs font-bold text-slate-800">
          Nama lokasi tidak sesuai alamat Anda?
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          Tidak apa-apa, alamat lengkap &amp; patokan tetap Anda isi di form. Pastikan posisi pinpoint di peta sudah sesuai dulu.
        </p>
      </div>

      <div>
        <label
          htmlFor="checkout-pinpoint-note"
          className="mb-1 block text-xs font-bold text-slate-700"
        >
          Detail Patokan Pintu Masuk (Opsional)
        </label>
        <input
          id="checkout-pinpoint-note"
          type="text"
          value={pinpointNote}
          onChange={(e) => onPinpointNoteChange(e.target.value)}
          placeholder="Contoh: Gedung A Lantai 2, Sebelah Apotek, Pintu Masuk Barat..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048987]"
        />
      </div>
    </ModalDialog>
  )
}
