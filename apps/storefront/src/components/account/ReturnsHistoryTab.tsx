"use client"

import { useState } from "react"
import { ExternalLink, RotateCcw } from "lucide-react"
import type {
  CustomerEligibleReturnOrder,
  ReturnClaimRecord,
  ReturnClaimStatus,
} from "@interdispo/shared-types"
import { formatRupiah } from "@/lib/data/format"
import { EmptyStateCard, StatusBadge, type StatusTone } from "@/components/ui"
import { ReturnClaimModal } from "@/components/tracking/ReturnClaimModal"

export const RETURN_CLAIM_STATUS_META: Record<
  ReturnClaimStatus,
  { label: string; tone: StatusTone }
> = {
  pending_review: { label: "Menunggu Review", tone: "warning" },
  approved: { label: "Disetujui", tone: "info" },
  rejected: { label: "Ditolak", tone: "danger" },
  refunded: { label: "Dana Dikembalikan", tone: "success" },
}

export function formatIndonesianDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return `${date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })} WIB`
}

export interface ReturnsHistoryTabProps {
  returnClaims: ReturnClaimRecord[]
  eligibleReturnOrders: CustomerEligibleReturnOrder[]
  defaultContact: string
  onClaimSubmitted: () => Promise<void> | void
  onSelectOrder?: (displayId: string) => void
}

export function ReturnsHistoryTab({
  returnClaims,
  eligibleReturnOrders,
  defaultContact,
  onClaimSubmitted,
  onSelectOrder,
}: ReturnsHistoryTabProps) {
  const [selectedOrder, setSelectedOrder] = useState<CustomerEligibleReturnOrder | null>(
    null
  )

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#01244D]">
            Pesanan Dapat Diajukan Retur
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pesanan yang telah diterima dan masih dalam masa jendela pengajuan komplain disertai video unboxing paket.
          </p>
        </div>

        {eligibleReturnOrders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs text-slate-600">
            Saat ini tidak ada pesanan terkirim yang berada dalam periode pengajuan klaim retur.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {eligibleReturnOrders.map((ord) => (
              <div
                key={ord.order_id}
                className="rounded-xl border border-[#048987]/30 bg-[#F0FBFB]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#014EA2]">
                      {ord.display_id}
                    </span>
                    <StatusBadge tone="success" size="sm">
                      Memenuhi Syarat Retur
                    </StatusBadge>
                  </div>
                  <p className="text-xs text-slate-600">
                    Diterima:{" "}
                    <span className="font-semibold text-slate-800">
                      {formatIndonesianDateTime(ord.delivered_at)}
                    </span>{" "}
                    &bull; Batas klaim:{" "}
                    <span className="font-semibold text-amber-700">
                      {formatIndonesianDateTime(ord.return_deadline_at)}
                    </span>
                  </p>
                  {ord.items.length > 0 && (
                    <p className="text-[11px] text-slate-500 truncate">
                      {ord.items.map((item) => `${item.title} (${item.quantity}x)`).join(", ")}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrder(ord)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#048987] hover:bg-[#03706e] text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ajukan Retur</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#01244D]">
            Riwayat Klaim Retur &amp; Komplain
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pantau status verifikasi video unboxing paket dan pengembalian dana Anda.
          </p>
        </div>

        {returnClaims.length === 0 ? (
          <EmptyStateCard
            icon={<RotateCcw className="w-7 h-7" />}
            title="Belum Ada Pengajuan Retur"
            description="Jika ada produk yang rusak, cacat, atau tidak sesuai saat paket dibuka, Anda dapat mengajukan klaim retur dari pesanan terkait."
            className="border-dashed bg-[#F8FAFC]"
          />
        ) : (
          <div className="space-y-3.5">
            {returnClaims.map((claim) => {
              const statusMeta = RETURN_CLAIM_STATUS_META[claim.status] ?? {
                label: claim.status,
                tone: "neutral" as StatusTone,
              }
              return (
                <div
                  key={claim.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#01244D]">
                        {claim.id}
                      </span>
                      {onSelectOrder ? (
                        <button
                          type="button"
                          onClick={() => onSelectOrder(claim.display_id)}
                          className="font-mono text-xs font-bold text-[#014EA2] hover:underline cursor-pointer"
                        >
                          Pesanan {claim.display_id}
                        </button>
                      ) : (
                        <span className="font-mono text-xs font-bold text-[#014EA2]">
                          Pesanan {claim.display_id}
                        </span>
                      )}
                      <StatusBadge tone={statusMeta.tone} size="sm">
                        {statusMeta.label}
                      </StatusBadge>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      {formatIndonesianDateTime(claim.created_at)}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <p className="font-bold text-[#01244D]">Alasan: {claim.reason}</p>
                    <p className="text-slate-600 leading-relaxed">{claim.description}</p>
                  </div>

                  {claim.items.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {claim.items.map((item, idx) => (
                        <span
                          key={`${claim.id}-${item.sku}-${idx}`}
                          className="px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-slate-200 text-[11px] text-slate-700"
                        >
                          {item.title} &times; {item.quantity}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                    <div className="flex flex-wrap items-center gap-4">
                      {claim.unboxing_video_url && (
                        <a
                          href={claim.unboxing_video_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#014EA2] hover:underline"
                        >
                          <span>Lihat Video Unboxing Paket</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {claim.refund_amount > 0 && (
                        <span className="font-mono font-bold text-[#048987]">
                          Nilai Refund: {formatRupiah(claim.refund_amount)}
                        </span>
                      )}
                    </div>
                  </div>

                  {claim.review_note && (
                    <div className="rounded-lg bg-[#EEF5FC] border border-[#BFDBFE] p-3 text-xs text-[#01244D]">
                      <span className="font-bold">Catatan Tim QA / CS: </span>
                      <span>{claim.review_note}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {selectedOrder && (
        <ReturnClaimModal
          open={Boolean(selectedOrder)}
          onClose={() => setSelectedOrder(null)}
          displayId={selectedOrder.display_id}
          items={selectedOrder.items}
          defaultContact={defaultContact}
          onSubmitted={async () => {
            await onClaimSubmitted()
          }}
        />
      )}
    </div>
  )
}
