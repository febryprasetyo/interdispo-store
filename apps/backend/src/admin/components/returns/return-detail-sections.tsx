import { Button } from "@medusajs/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminPanel,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  MediaPlay,
} from "../ui"
import type { ReturnClaimRecord } from "./types"

export interface ReturnDetailSectionsProps {
  claim: ReturnClaimRecord
  onOpenVideoModal: () => void
}

/**
 * Left 2/3 detail panels for `/app/returns/:id`:
 * 1. Bukti Video Unboxing (inline video player + metadata + supporting photos)
 * 2. Rincian Item & Alasan Retur (reason, full description, item table, refund total)
 */
export function ReturnDetailSections({
  claim,
  onOpenVideoModal,
}: ReturnDetailSectionsProps) {
  const hasVideo = Boolean(claim.unboxing_video_url?.trim())
  const totalQty = claim.items.reduce((acc, item) => acc + item.quantity, 0)

  return (
    <div className="flex flex-col gap-5">
      <AdminPanel
        title="Bukti Video Unboxing"
        description="Pemeriksaan video unboxing utuh tanpa jeda sesuai SOP keamanan alat kesehatan Kemenkes RI."
        actions={
          hasVideo ? (
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="small" onClick={onOpenVideoModal}>
                <MediaPlay className="w-3.5 h-3.5" />
                Perbesar Video
              </Button>
              <a
                href={claim.unboxing_video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-ui-border-base hover:underline"
                style={{ color: "var(--id-primary)" }}
              >
                Tab Baru
                <ArrowUpRightOnBox className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : undefined
        }
      >
        <div className="flex flex-col gap-4">
          {hasVideo ? (
            <div
              className="rounded-lg overflow-hidden border"
              style={{
                borderColor: "var(--id-border)",
                backgroundColor: "#000000",
              }}
            >
              <video
                key={claim.unboxing_video_url}
                controls
                preload="metadata"
                src={claim.unboxing_video_url}
                className="w-full max-h-[420px] object-contain"
              />
            </div>
          ) : (
            <div
              className="rounded-lg p-4 text-xs leading-relaxed"
              style={{
                backgroundColor: "rgba(220, 38, 38, 0.08)",
                border: "1px solid rgba(220, 38, 38, 0.25)",
                color: "#dc2626",
              }}
            >
              Bukti video unboxing tidak dilampirkan oleh pelanggan. Sesuai SOP
              produk medis steril, klaim tanpa bukti video unboxing utuh tidak
              memenuhi syarat persetujuan retur.
            </div>
          )}

          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg p-3.5 text-xs"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
            }}
          >
            <div className="flex flex-col gap-1">
              <span style={{ color: "var(--id-text-muted)" }}>Status Bukti Video</span>
              <div>
                <AdminStatusBadge
                  tone={hasVideo ? "success" : "danger"}
                  label={hasVideo ? "Video Terlampir" : "Belum Ada Video"}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span style={{ color: "var(--id-text-muted)" }}>Foto Pendukung</span>
              <span className="font-semibold" style={{ color: "var(--id-heading)" }}>
                {claim.photo_urls.length > 0
                  ? `${claim.photo_urls.length} foto terlampir`
                  : "Tidak ada foto tambahan"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span style={{ color: "var(--id-text-muted)" }}>Waktu Unggah Klaim</span>
              <span className="font-medium" style={{ color: "var(--id-text)" }}>
                {formatDateTimeId(claim.created_at)}
              </span>
            </div>
          </div>

          {claim.photo_urls.length > 0 ? (
            <div className="flex flex-col gap-2">
              <span
                className="text-xs font-semibold"
                style={{ color: "var(--id-heading)" }}
              >
                Lampiran Foto Tambahan ({claim.photo_urls.length})
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {claim.photo_urls.map((url, idx) => (
                  <a
                    key={`${url}-${idx}`}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-lg overflow-hidden border aspect-square"
                    style={{
                      borderColor: "var(--id-border)",
                      backgroundColor: "var(--id-surface-subtle)",
                    }}
                  >
                    <img
                      src={url}
                      alt={`Foto bukti retur ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </AdminPanel>

      <AdminPanel
        title="Rincian Item & Alasan Retur"
        description={`${claim.items.length} jenis produk (${totalQty} unit) diajukan pada klaim ini`}
      >
        <div className="flex flex-col gap-4">
          <div
            className="rounded-lg p-3.5 flex flex-col gap-1.5"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
            }}
          >
            <div
              className="text-xs font-semibold"
              style={{ color: "var(--id-primary)" }}
            >
              Alasan Retur: {claim.reason}
            </div>
            <p
              className="text-xs leading-relaxed whitespace-pre-line"
              style={{ color: "var(--id-text)" }}
            >
              {claim.description || "Tidak ada keterangan tambahan dari pelanggan."}
            </p>
          </div>

          {claim.items.length > 0 ? (
            <div
              className="rounded-lg border overflow-hidden"
              style={{ borderColor: "var(--id-border)" }}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr
                      style={{
                        backgroundColor: "var(--id-table-head)",
                        borderBottom: "1px solid var(--id-border)",
                      }}
                    >
                      <th className="py-2.5 px-3.5 font-semibold">Produk Medis</th>
                      <th className="py-2.5 px-3.5 font-semibold">SKU / Batch</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Qty</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">
                        Harga Satuan
                      </th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {claim.items.map((item, idx) => {
                      const lineTotal = item.quantity * item.unit_price
                      return (
                        <tr
                          key={`${item.sku}-${idx}`}
                          style={{ borderBottom: "1px solid var(--id-border)" }}
                        >
                          <td
                            className="py-2.5 px-3.5 font-medium"
                            style={{ color: "var(--id-heading)" }}
                          >
                            {item.title}
                          </td>
                          <td
                            className="py-2.5 px-3.5 font-mono"
                            style={{ color: "var(--id-text-muted)" }}
                          >
                            <div>{item.sku}</div>
                            {item.batch_number ? (
                              <div style={{ color: "var(--id-teal)" }}>
                                Batch: {item.batch_number}
                              </div>
                            ) : null}
                          </td>
                          <td
                            className="py-2.5 px-3.5 text-right font-mono tabular-nums"
                            style={{ color: "var(--id-text)" }}
                          >
                            {item.quantity}x
                          </td>
                          <td
                            className="py-2.5 px-3.5 text-right font-mono tabular-nums"
                            style={{ color: "var(--id-text)" }}
                          >
                            {formatRupiah(item.unit_price)}
                          </td>
                          <td
                            className="py-2.5 px-3.5 text-right font-mono font-semibold tabular-nums"
                            style={{ color: "var(--id-heading)" }}
                          >
                            {formatRupiah(lineTotal)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div
                className="flex items-center justify-between px-3.5 py-3 text-xs font-semibold"
                style={{ backgroundColor: "var(--id-surface-subtle)" }}
              >
                <span style={{ color: "var(--id-heading)" }}>
                  Total Estimasi Nilai Refund
                </span>
                <span
                  className="font-mono text-sm tabular-nums"
                  style={{ color: "var(--id-heading)" }}
                >
                  {formatRupiah(claim.refund_amount)}
                </span>
              </div>
            </div>
          ) : (
            <div
              className="text-xs py-4 text-center rounded-lg border"
              style={{
                borderColor: "var(--id-border)",
                color: "var(--id-text-muted)",
              }}
            >
              Rincian item klaim tidak tersedia.
            </div>
          )}
        </div>
      </AdminPanel>
    </div>
  )
}

export interface ReturnCustomerOrderPanelProps {
  claim: ReturnClaimRecord
}

/**
 * Right 1/3 top panel: Informasi Pelanggan & Pesanan Terkait.
 */
export function ReturnCustomerOrderPanel({
  claim,
}: ReturnCustomerOrderPanelProps) {
  return (
    <AdminPanel
      title="Informasi Pelanggan & Pesanan Terkait"
      description="Data pemohon klaim dan referensi pesanan asal"
    >
      <div className="flex flex-col gap-3 text-xs">
        <div className="flex items-start justify-between gap-2">
          <span style={{ color: "var(--id-text-muted)" }}>Pelanggan</span>
          <div className="text-right">
            <div className="font-semibold" style={{ color: "var(--id-heading)" }}>
              {claim.customer_name}
            </div>
            {claim.customer_id ? (
              <button
                type="button"
                onClick={() =>
                  navigateAdmin(
                    `/app/interdispo-customers/${encodeURIComponent(claim.customer_id!)}`
                  )
                }
                className="text-[11px] font-medium hover:underline cursor-pointer"
                style={{ color: "var(--id-primary)" }}
              >
                Lihat Profil Pelanggan
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span style={{ color: "var(--id-text-muted)" }}>Kontak</span>
          <span className="font-mono" style={{ color: "var(--id-text)" }}>
            {claim.customer_contact}
          </span>
        </div>

        <div
          className="pt-3 flex items-center justify-between gap-2"
          style={{ borderTop: "1px solid var(--id-border)" }}
        >
          <span style={{ color: "var(--id-text-muted)" }}>Nomor Pesanan</span>
          <button
            type="button"
            onClick={() =>
              navigateAdmin(
                `/app/interdispo-orders/${encodeURIComponent(claim.order_id)}`
              )
            }
            className="inline-flex items-center gap-1 font-mono font-semibold hover:underline cursor-pointer"
            style={{ color: "var(--id-primary)" }}
          >
            {claim.display_id}
            <ArrowUpRightOnBox className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span style={{ color: "var(--id-text-muted)" }}>ID Klaim</span>
          <span className="font-mono" style={{ color: "var(--id-text)" }}>
            {claim.id}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span style={{ color: "var(--id-text-muted)" }}>Diajukan</span>
          <span style={{ color: "var(--id-text)" }}>
            {formatDateTimeId(claim.created_at)}
          </span>
        </div>

        {claim.reviewed_at ? (
          <div
            className="pt-3 flex flex-col gap-1"
            style={{ borderTop: "1px solid var(--id-border)" }}
          >
            <span style={{ color: "var(--id-text-muted)" }}>
              Terakhir Ditinjau
            </span>
            <span className="font-medium" style={{ color: "var(--id-text)" }}>
              {formatDateTimeId(claim.reviewed_at)}
            </span>
            {claim.reviewer_email ? (
              <span
                className="font-mono text-[11px]"
                style={{ color: "var(--id-text-muted)" }}
              >
                Oleh {claim.reviewer_email}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </AdminPanel>
  )
}
