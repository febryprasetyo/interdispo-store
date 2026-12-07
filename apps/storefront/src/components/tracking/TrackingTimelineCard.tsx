"use client"

import { Check, MapPin, Package, Truck } from "lucide-react"
import type { BiteshipTrackingEvent } from "@interdispo/shared-types"
import { formatTrackingDateTime } from "./types"
import { useStoreName } from "@/context/StoreSettingsContext"

export interface TrackingTimelineCardProps {
  trackingHistory: BiteshipTrackingEvent[]
  createdAt: string
  paymentStatus: string
  courierName: string
  serviceName: string
}

const STATUS_LABELS: Record<string, string> = {
  confirmed: "Resi Dibuat — Menunggu Pickup Kurir",
  allocated: "Kurir Ditugaskan",
  picking_up: "Kurir Menuju Lokasi Pickup",
  picked: "Paket Telah Diambil Kurir",
  dropping_off: "Paket Dalam Perjalanan ke Alamat Tujuan",
  delivered: "Paket Diterima di Alamat Tujuan",
  returned: "Paket Dikembalikan",
  cancelled: "Pengiriman Dibatalkan",
}

export function TrackingTimelineCard({
  trackingHistory,
  createdAt,
  paymentStatus,
  courierName,
  serviceName,
}: TrackingTimelineCardProps) {
  const storeName = useStoreName()
  const hasHistory = trackingHistory.length > 0
  const isPaid = paymentStatus === "paid" || paymentStatus === "settlement" || paymentStatus === "capture"

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 mb-5">
        <h2 className="text-base font-bold text-[#01244D]">
          Riwayat Status &amp; Pelacakan Kurir
        </h2>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Truck className="w-3.5 h-3.5 text-[#014EA2]" aria-hidden="true" />
          {courierName} {serviceName}
        </span>
      </div>

      {hasHistory ? (
        <ol className="space-y-0">
          {trackingHistory.map((ev, idx) => {
            const isFirst = idx === 0
            const isLast = idx === trackingHistory.length - 1
            const title = STATUS_LABELS[ev.status] ?? ev.status
            return (
              <li
                key={`${ev.status}-${ev.updated_at}-${idx}`}
                className="relative flex gap-4 pb-6 last:pb-0"
              >
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-[#15803D]"
                  />
                )}
                <div
                  className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 ${
                    ev.status === "delivered" || !isFirst
                      ? "bg-[#15803D] border-[#15803D] text-white"
                      : "bg-[#014EA2] border-[#014EA2] text-white"
                  }`}
                >
                  {ev.status === "delivered" || !isFirst ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Package className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <h3 className="text-sm font-bold text-[#01244D]">{title}</h3>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {formatTrackingDateTime(ev.updated_at)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    {ev.note}
                  </p>
                  {ev.location && (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      {ev.location}
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      ) : (
        <ol className="space-y-0">
          <li className="relative flex gap-4 pb-6">
            <span
              aria-hidden="true"
              className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-[#15803D]"
            />
            <div className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 bg-[#15803D] border-[#15803D] text-white">
              <Check className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h3 className="text-sm font-bold text-[#01244D]">Pesanan Dibuat</h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {formatTrackingDateTime(createdAt)}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Pesanan Anda telah tercatat di sistem {storeName}.
              </p>
            </div>
          </li>
          <li className="relative flex gap-4">
            <div
              className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 ${
                isPaid
                  ? "bg-[#014EA2] border-[#014EA2] text-white"
                  : "bg-white border-slate-300 text-slate-400"
              }`}
            >
              <Package className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <h3 className="text-sm font-bold text-[#01244D]">
                {isPaid
                  ? "Pembayaran Lunas — Menunggu Resi Gudang"
                  : "Menunggu Pembayaran"}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {isPaid
                  ? "Tim gudang sedang menyiapkan paket dan menjadwalkan pickup kurir."
                  : "Selesaikan pembayaran agar pesanan dapat segera diproses dan dikirim."}
              </p>
            </div>
          </li>
        </ol>
      )}
    </div>
  )
}
