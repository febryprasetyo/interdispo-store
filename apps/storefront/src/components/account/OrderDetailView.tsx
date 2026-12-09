"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { ExternalLink, Loader2, RotateCcw, Truck } from "lucide-react"
import type { BiteshipTrackingEvent, ReturnClaimRecord } from "@interdispo/shared-types"
import { useAuth, type CustomerOrderSummary } from "@/context/AuthContext"
import { formatRupiah } from "@/lib/data/format"
import { SkeletonRegion, StatusBadge, type StatusTone } from "@/components/ui"
import { TrackingTimelineSkeleton } from "./AccountSkeletons"
import { ReturnClaimModal } from "@/components/tracking/ReturnClaimModal"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import {
  formatIndonesianDateTime,
  RETURN_CLAIM_STATUS_META,
} from "./ReturnsHistoryTab"

interface LiveOrderDetailPayload {
  displayId: string
  paymentStatus?: string
  shippingStatus?: string
  courierName?: string
  serviceName?: string
  waybillId?: string | null
  shippingSummary?: string
  returnEligible?: boolean
  tracking_history?: BiteshipTrackingEvent[]
  returnClaims?: ReturnClaimRecord[]
}

export interface OrderDetailViewProps {
  order: CustomerOrderSummary
  defaultContact?: string
  onBack: () => void
}

export function OrderDetailView({
  order,
  defaultContact = "",
  onBack,
}: OrderDetailViewProps) {
  const { policies } = useStoreSettings()
  const { refreshAccountData } = useAuth()
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false)
  const [liveDetail, setLiveDetail] = useState<LiveOrderDetailPayload | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(true)

  const fetchLiveDetail = useCallback(async () => {
    setIsLoadingDetail(true)
    try {
      const res = await fetch(
        `/api/store/interdispo/account/orders/${encodeURIComponent(order.displayId)}`,
        { cache: "no-store" }
      )
      if (!res.ok) return
      const body = (await res.json().catch(() => ({}))) as {
        order?: LiveOrderDetailPayload
      }
      if (body.order) {
        setLiveDetail(body.order)
      }
    } catch {
      // Keep summary fallback if live fetch fails
    } finally {
      setIsLoadingDetail(false)
    }
  }, [order.displayId])

  useEffect(() => {
    void fetchLiveDetail()
  }, [fetchLiveDetail])

  const courierName = liveDetail?.courierName || order.courierName || "-"
  const serviceName = liveDetail?.serviceName || order.serviceName || "-"
  const waybillId = liveDetail?.waybillId ?? order.waybillId
  const shippingSummary = liveDetail?.shippingSummary || order.shippingAddress || "-"
  const trackingHistory = liveDetail?.tracking_history ?? []
  const returnClaims = liveDetail?.returnClaims ?? []
  const returnEligible = liveDetail?.returnEligible ?? Boolean(order.returnEligible)

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-[#01244D]">
            Pesanan: {order.displayId}
          </h2>
          <p className="text-xs font-semibold mt-0.5 text-amber-600">
            ({order.statusLabel})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {order.paymentStatus === "unpaid" && (
            <Link
              href={`/checkout/payment/${encodeURIComponent(order.displayId)}`}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors"
            >
              Bayar Sekarang
            </Link>
          )}
          {returnEligible && (
            <button
              type="button"
              onClick={() => setIsReturnModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#048987] hover:bg-[#03706e] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ajukan Komplain / Retur</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
              <th className="py-2.5">Produk</th>
              <th className="py-2.5">Harga</th>
              <th className="py-2.5 text-center">Jumlah</th>
              <th className="py-2.5 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((item, idx) => (
              <tr key={`${item.sku}-${idx}`} className="hover:bg-slate-50/50">
                <td className="py-3 pr-4 font-semibold text-[#01244D]">
                  {item.title}
                  <div className="text-[11px] font-normal text-slate-500">
                    SKU: {item.sku} {item.variant ? `| Varian: ${item.variant}` : ""}
                  </div>
                </td>
                <td className="py-3 font-mono text-slate-700">
                  {formatRupiah(item.price)}
                </td>
                <td className="py-3 text-center font-mono font-bold text-slate-800">
                  {item.quantity}
                </td>
                <td className="py-3 text-right font-mono font-bold text-[#014EA2]">
                  {formatRupiah(item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 sm:p-5 space-y-2 text-xs max-w-sm ml-auto">
        <div className="flex justify-between text-slate-600">
          <span>Total Harga Produk</span>
          <span className="font-mono">{formatRupiah(order.subtotal)}</span>
        </div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>Diskon Promo</span>
            <span className="font-mono text-emerald-600">
              -{formatRupiah(order.discountAmount)}
            </span>
          </div>
        )}
        {order.pointsDiscountAmount > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>Potongan Poin</span>
            <span className="font-mono text-emerald-600">
              -{formatRupiah(order.pointsDiscountAmount)}
            </span>
          </div>
        )}
        <div className="flex justify-between text-slate-600">
          <span>Ongkos Kirim ({courierName})</span>
          <span className="font-mono">{formatRupiah(order.shippingFee)}</span>
        </div>
        {order.insuranceFee > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>Asuransi Pengiriman</span>
            <span className="font-mono">{formatRupiah(order.insuranceFee)}</span>
          </div>
        )}
        <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-[#01244D]">
          <span>Total Belanja</span>
          <span className="font-mono text-[#014EA2]">{formatRupiah(order.grossAmount)}</span>
        </div>
        {order.pointsEarned && order.pointsEarned.status !== "void" && order.pointsEarned.points > 0 && (
          <div className="flex justify-between items-center text-slate-600">
            <span>Poin didapat</span>
            <span className="font-mono font-semibold text-amber-600">
              +{order.pointsEarned.points.toLocaleString("id-ID")}{" "}
              {order.pointsEarned.status === "pending" ? "(tertunda)" : "(aktif)"}
            </span>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#01244D] flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#014EA2]" />
            <span>Status Pesanan &amp; Pelacakan Kurir</span>
          </h3>
          {isLoadingDetail && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#014EA2]" />
              <span>Memuat pelacakan...</span>
            </span>
          )}
        </div>

        {isLoadingDetail && trackingHistory.length === 0 ? (
          <SkeletonRegion label="Memuat pelacakan kurir">
            <TrackingTimelineSkeleton />
          </SkeletonRegion>
        ) : (
        <div className="relative pl-6 border-l-2 border-[#014EA2] space-y-4">
          {trackingHistory.length > 0 ? (
            [...trackingHistory].reverse().map((ev, idx) => (
              <div key={`${ev.updated_at}-${idx}`} className="relative">
                <div
                  className={`absolute -left-[31px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ring-2 ${
                    idx === 0
                      ? "bg-[#048987] ring-[#048987]/30"
                      : "bg-[#014EA2] ring-[#014EA2]/30"
                  }`}
                />
                <p className="text-xs font-bold text-[#01244D] uppercase">{ev.status}</p>
                {ev.note && <p className="text-xs text-slate-600 mt-0.5">{ev.note}</p>}
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                  {formatIndonesianDateTime(ev.updated_at)}
                  {ev.location ? ` • ${ev.location}` : ""}
                </p>
              </div>
            ))
          ) : (
            <>
              <div className="relative">
                <div className="absolute -left-[31px] top-0.5 w-3.5 h-3.5 rounded-full bg-[#014EA2] border-2 border-white ring-2 ring-[#014EA2]/30" />
                <p className="text-xs font-bold text-[#01244D]">PESANAN DIBUAT</p>
                <p className="text-[11px] text-slate-500 font-mono">{order.createdAt}</p>
              </div>
              {order.paymentStatus !== "unpaid" && (
                <div className="relative">
                  <div className="absolute -left-[31px] top-0.5 w-3.5 h-3.5 rounded-full bg-[#048987] border-2 border-white ring-2 ring-[#048987]/30" />
                  <p className="text-xs font-bold text-[#048987]">PEMBAYARAN TERVERIFIKASI</p>
                  <p className="text-[11px] text-slate-500">{policies.orderPaidStatusNote}</p>
                </div>
              )}
            </>
          )}
        </div>
        )}
      </div>

      <div>
        <h3 className="text-sm font-bold text-[#01244D] mb-3">Informasi Pengiriman</h3>
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 text-xs space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
            <span className="text-slate-500 font-medium">Kurir Ekspedisi:</span>
            <span className="sm:col-span-2 font-bold text-slate-800">
              {courierName} ({serviceName})
            </span>
          </div>
          {waybillId && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
              <span className="text-slate-500 font-medium">Nomor Resi:</span>
              <span className="sm:col-span-2 font-mono font-bold text-[#014EA2]">
                {waybillId}
              </span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
            <span className="text-slate-500 font-medium">Alamat Tujuan:</span>
            <span className="sm:col-span-2 text-slate-800">{shippingSummary}</span>
          </div>
        </div>
      </div>

      {returnClaims.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-[#01244D] mb-3">
            Riwayat Klaim Retur Pesanan Ini
          </h3>
          <div className="space-y-2.5">
            {returnClaims.map((claim) => {
              const statusMeta = RETURN_CLAIM_STATUS_META[claim.status] ?? {
                label: claim.status,
                tone: "neutral" as StatusTone,
              }
              return (
                <div
                  key={claim.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#01244D]">{claim.id}</span>
                      <StatusBadge tone={statusMeta.tone} size="sm">
                        {statusMeta.label}
                      </StatusBadge>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatIndonesianDateTime(claim.created_at)}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-800">Alasan: {claim.reason}</p>
                  <p className="text-slate-600">{claim.description}</p>
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    {claim.unboxing_video_url && (
                      <a
                        href={claim.unboxing_video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[#014EA2] hover:underline"
                      >
                        <span>Video Unboxing Paket</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {claim.refund_amount > 0 && (
                      <span className="font-mono font-bold text-[#048987]">
                        Refund: {formatRupiah(claim.refund_amount)}
                      </span>
                    )}
                  </div>
                  {claim.review_note && (
                    <p className="text-[11px] text-[#01244D] bg-[#EEF5FC] border border-[#BFDBFE] rounded-lg px-3 py-2">
                      <strong>Catatan QA / CS:</strong> {claim.review_note}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onBack}
        className="px-5 py-2.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
      >
        Kembali ke Daftar Pesanan
      </button>

      <ReturnClaimModal
        open={isReturnModalOpen}
        onClose={() => setIsReturnModalOpen(false)}
        displayId={order.displayId}
        defaultContact={defaultContact}
        items={order.items.map((item) => ({
          sku: item.sku,
          title: item.title,
          quantity: item.quantity,
        }))}
        onSubmitted={async () => {
          await Promise.all([fetchLiveDetail(), refreshAccountData()])
        }}
      />
    </div>
  )
}
