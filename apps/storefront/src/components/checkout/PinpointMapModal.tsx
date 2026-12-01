"use client"

import { MapPin } from "lucide-react"
import { ModalDialog } from "@/components/ui"
import type { BiteshipAreaOption } from "@/lib/api/types"

export interface PinpointMapModalProps {
  open: boolean
  selectedArea: BiteshipAreaOption
  pinpointNote: string
  onPinpointNoteChange: (value: string) => void
  onClose: () => void
  onConfirm: () => void
}

/**
 * Interactive pinpoint location modal for instant courier delivery coordinates.
 */
export function PinpointMapModal({
  open,
  selectedArea,
  pinpointNote,
  onPinpointNoteChange,
  onClose,
  onConfirm,
}: PinpointMapModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Tentukan Titik Koordinat Pengiriman"
      headerVariant="light"
      maxWidthClassName="max-w-lg"
      icon={<MapPin className="h-5 w-5 text-[#048987]" />}
      bodyClassName="p-6 space-y-4"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-[#048987] px-5 py-2 text-xs font-bold text-white hover:bg-[#03706e] transition-colors"
          >
            Simpan Titik Pinpoint
          </button>
        </>
      }
    >
      <div className="relative h-44 w-full rounded-xl overflow-hidden border border-slate-200 bg-[#E2E8F0] flex flex-col items-center justify-center text-center p-4">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#014EA2_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="relative z-10 flex flex-col items-center">
          <div className="h-10 w-10 rounded-full bg-[#048987] text-white flex items-center justify-center shadow-lg animate-bounce">
            <MapPin className="h-6 w-6" />
          </div>
          <span className="mt-2 inline-block rounded-md bg-white/95 px-2.5 py-1 text-xs font-bold text-[#01244D] shadow-sm">
            {selectedArea.district}, {selectedArea.city}
          </span>
          <span className="mt-0.5 font-mono text-[11px] text-slate-500">
            Lat: {selectedArea.latitude ?? -6.2425}, Long:{" "}
            {selectedArea.longitude ?? 106.7978}
          </span>
        </div>
      </div>

      <div>
        <label
          htmlFor="checkout-pinpoint-note"
          className="block text-xs font-bold text-slate-700 mb-1"
        >
          Detail Lokasi / Patokan Pintu Masuk
        </label>
        <input
          id="checkout-pinpoint-note"
          type="text"
          value={pinpointNote}
          onChange={(e) => onPinpointNoteChange(e.target.value)}
          placeholder="Contoh: Gedung A Lantai 2, Sebelah Apotek, Pintu Masuk Barat..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048987]"
        />
        <p className="mt-1 text-[11px] text-slate-500">
          Driver Gojek/Grab akan menerima koordinat ini secara otomatis untuk penjemputan &amp; pengantaran presisi.
        </p>
      </div>
    </ModalDialog>
  )
}
