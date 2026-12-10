import { Button, Copy } from "@medusajs/ui"
import { useMemo } from "react"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminEmptyState,
  AdminPanel,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  CubeSolid,
  ImageFallbackIcon,
  TruckFast,
} from "../ui"
import {
  formatPaymentChannel,
  getMidtransPaymentMeta,
  getOrderShippingMeta,
} from "./interdispo-orders-helpers"
import type {
  OrderDetailRecord,
  OrderPaymentRefund,
  OrderTimelineEntry,
} from "./order-api"

export interface OrderDetailSectionsProps {
  order: OrderDetailRecord
  canDispatchPickup: boolean
  creatingShipment: boolean
  onPrintLabel: () => void
  onRequestPickup: () => void
}

function buildOrderTimeline(order: OrderDetailRecord): OrderTimelineEntry[] {
  const entries: OrderTimelineEntry[] = []
  if (order.createdAt) {
    entries.push({
      id: "created",
      title: "Pesanan Dibuat",
      detail: `Nomor ${order.displayId} tercatat di sistem.`,
      timestamp: order.createdAt,
    })
  }

  const capturedAt = order.paymentCollections
    .flatMap((c) => c.payments ?? [])
    .map((p) => p.captured_at)
    .find(Boolean)
  const paymentMeta = getMidtransPaymentMeta(order.paymentStatus)
  if (capturedAt || ["settlement", "capture"].includes(order.paymentStatus.toLowerCase())) {
    entries.push({
      id: "payment",
      title: `Pembayaran ${paymentMeta.label}`,
      detail: order.interdispo?.payment_channel
        ? `Kanal: ${formatPaymentChannel(order.interdispo.payment_channel)}`
        : undefined,
      timestamp: capturedAt ?? order.updatedAt,
    })
  }

  if (order.interdispo?.label_printed_at) {
    entries.push({
      id: "label-printed",
      title: "Label Pengiriman Dicetak",
      detail: `Total dicetak ${order.interdispo.label_print_count}x.`,
      timestamp: order.interdispo.label_printed_at,
    })
  }

  order.trackingHistory.forEach((ev, idx) => {
    entries.push({
      id: `track-${idx}-${ev.updated_at}`,
      title: ev.note || "Pembaruan Kurir",
      detail: ev.location || undefined,
      timestamp: ev.updated_at,
    })
  })

  order.paymentCollections
    .flatMap((c) => c.payments ?? [])
    .flatMap((p) => p.refunds ?? [])
    .forEach((ref) => {
      entries.push({
        id: `refund-${ref.id}`,
        title: `Refund ${formatRupiah(Number(ref.amount || 0))}`,
        detail: ref.note || ref.reason || "Pengembalian dana diproses.",
        timestamp: ref.created_at ?? null,
      })
    })

  if (order.deliveredAt) {
    entries.push({
      id: "delivered",
      title: "Pesanan Diterima Pelanggan",
      detail: "Pengiriman selesai.",
      timestamp: order.deliveredAt,
    })
  }
  if (order.canceledAt || order.status.toLowerCase() === "canceled") {
    entries.push({
      id: "canceled",
      title: "Pesanan Dibatalkan",
      detail: "Status pesanan diubah menjadi dibatalkan.",
      timestamp: order.canceledAt ?? order.updatedAt,
    })
  }

  entries.sort((a, b) => {
    const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0
    const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0
    return tb - ta
  })
  if (entries.length > 0) entries[0].active = true
  return entries
}

/**
 * Left 2/3 column of the Order Detail page: items & totals, payment & refunds,
 * shipping & waybill tracking, and chronological order timeline.
 */
export function OrderDetailSections({
  order,
  canDispatchPickup,
  creatingShipment,
  onPrintLabel,
  onRequestPickup,
}: OrderDetailSectionsProps) {
  const paymentMeta = getMidtransPaymentMeta(order.paymentStatus)
  const shippingMeta = getOrderShippingMeta(order.interdispo?.shipping_status)
  const showRequestPickup =
    !order.waybillId && canDispatchPickup && order.status.toLowerCase() !== "canceled"

  const refunds = useMemo<OrderPaymentRefund[]>(
    () => order.paymentCollections.flatMap((c) => c.payments ?? []).flatMap((p) => p.refunds ?? []),
    [order.paymentCollections]
  )
  const capturedAt = useMemo(
    () =>
      order.paymentCollections
        .flatMap((c) => c.payments ?? [])
        .map((p) => p.captured_at)
        .find(Boolean) ?? null,
    [order.paymentCollections]
  )
  const timeline = useMemo(() => buildOrderTimeline(order), [order])
  const latestTracking = order.trackingHistory.slice(0, 4)
  const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Ringkasan Produk & Rincian Biaya */}
      <AdminPanel
        title="Ringkasan Produk & Rincian Biaya"
        description={`${order.items.length} jenis produk • ${totalQty} total unit`}
        padding="flush"
      >
        {order.items.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title="Belum ada item produk"
              description="Pesanan ini tidak memiliki rincian item produk."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className="border-b text-[11px] font-semibold uppercase tracking-wide"
                  style={{
                    borderColor: "var(--id-border)",
                    backgroundColor: "var(--id-surface-subtle)",
                    color: "var(--id-text-muted)",
                  }}
                >
                  <th className="py-2.5 px-4">Produk</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3 text-right">Harga Satuan</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-4 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--id-border)" }}>
                {order.items.map((item) => {
                  const thumb = item.thumbnail || item.variant?.product?.thumbnail
                  const variantLabel = item.variant_title || item.variant?.title || item.subtitle
                  const sku = item.variant_sku || item.variant?.sku
                  return (
                    <tr key={item.id} className="text-xs">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={item.title}
                              className="w-10 h-10 rounded-md object-cover border shrink-0"
                              style={{ borderColor: "var(--id-border)" }}
                            />
                          ) : (
                            <div
                              className="w-10 h-10 rounded-md border flex items-center justify-center shrink-0"
                              style={{
                                borderColor: "var(--id-border)",
                                backgroundColor: "var(--id-surface-subtle)",
                                color: "var(--id-text-muted)",
                              }}
                            >
                              <ImageFallbackIcon className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                              {item.title}
                            </p>
                            {variantLabel ? (
                              <p className="text-[11px] truncate" style={{ color: "var(--id-text-muted)" }}>
                                {variantLabel}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                        {sku || "—"}
                      </td>
                      <td className="py-3 px-3 text-right font-mono" style={{ color: "var(--id-text)" }}>
                        {formatRupiah(item.unit_price)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold" style={{ color: "var(--id-text)" }}>
                        {item.quantity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold" style={{ color: "var(--id-heading)" }}>
                        {formatRupiah(item.subtotal)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div
          className="border-t px-5 py-4 flex flex-col gap-2 text-xs"
          style={{ borderColor: "var(--id-border)", backgroundColor: "var(--id-surface-subtle)" }}
        >
          <div className="flex items-center justify-between">
            <span style={{ color: "var(--id-text-muted)" }}>Subtotal Produk</span>
            <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
              {formatRupiah(order.subtotal)}
            </span>
          </div>
          {order.discountTotal > 0 ? (
            <div className="flex items-center justify-between">
              <span style={{ color: "var(--id-text-muted)" }}>Diskon / Voucher</span>
              <span className="font-mono font-medium" style={{ color: "var(--id-teal)" }}>
                -{formatRupiah(order.discountTotal)}
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-between">
            <span style={{ color: "var(--id-text-muted)" }}>Ongkos Kirim</span>
            <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
              {formatRupiah(order.shippingTotal)}
            </span>
          </div>
          {order.taxTotal > 0 ? (
            <div className="flex items-center justify-between">
              <span style={{ color: "var(--id-text-muted)" }}>Pajak</span>
              <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                {formatRupiah(order.taxTotal)}
              </span>
            </div>
          ) : null}
          <div
            className="flex items-center justify-between pt-2 mt-1 border-t text-sm font-bold"
            style={{ borderColor: "var(--id-border)", color: "var(--id-heading)" }}
          >
            <span>Total Akhir ({order.currencyCode})</span>
            <span className="font-mono">{formatRupiah(order.total)}</span>
          </div>
        </div>
      </AdminPanel>

      {/* 2. Detail Pembayaran & Riwayat Refund */}
      <AdminPanel
        title="Detail Pembayaran & Riwayat Refund"
        description="Status transaksi pembayaran, kanal, nominal, dan catatan pengembalian dana."
        actions={<AdminStatusBadge tone={paymentMeta.tone} label={paymentMeta.label} />}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="flex flex-col gap-1">
            <span style={{ color: "var(--id-text-muted)" }}>Kanal / Metode Pembayaran</span>
            <span className="font-semibold" style={{ color: "var(--id-heading)" }}>
              {formatPaymentChannel(order.interdispo?.payment_channel)}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span style={{ color: "var(--id-text-muted)" }}>Nominal Transaksi</span>
            <span className="font-mono font-semibold" style={{ color: "var(--id-heading)" }}>
              {formatRupiah(order.interdispo?.gross_amount || order.total)}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span style={{ color: "var(--id-text-muted)" }}>ID Transaksi Pembayaran</span>
            {order.interdispo?.midtrans_order_id ? (
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs truncate" style={{ color: "var(--id-text)" }}>
                  {order.interdispo.midtrans_order_id}
                </span>
                <Copy content={order.interdispo.midtrans_order_id} variant="mini" />
              </div>
            ) : (
              <span style={{ color: "var(--id-text-muted)" }}>—</span>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <span style={{ color: "var(--id-text-muted)" }}>Waktu Pelunasan</span>
            <span style={{ color: "var(--id-text)" }}>
              {capturedAt ? formatDateTimeId(capturedAt) : "Belum tercatat"}
            </span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--id-border)" }}>
          <h3 className="text-xs font-semibold mb-2" style={{ color: "var(--id-heading)" }}>
            Riwayat Refund ({refunds.length})
          </h3>
          {refunds.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
              Belum ada pengembalian dana untuk pesanan ini.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {refunds.map((ref) => (
                <div
                  key={ref.id}
                  className="rounded-lg border px-3 py-2 flex items-center justify-between gap-3 text-xs"
                  style={{ borderColor: "var(--id-border)", backgroundColor: "var(--id-surface-subtle)" }}
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate" style={{ color: "var(--id-text)" }}>
                      {ref.note || ref.reason || "Pengembalian dana"}
                    </p>
                    <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                      {formatDateTimeId(ref.created_at)}
                    </p>
                  </div>
                  <span className="font-mono font-semibold shrink-0" style={{ color: "var(--tag-red-text)" }}>
                    -{formatRupiah(Number(ref.amount || 0))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </AdminPanel>

      {/* 3. Detail Pengiriman & Resi */}
      <AdminPanel
        title="Detail Pengiriman & Resi"
        description="Informasi kurir, nomor resi, pencetakan label, dan ringkasan pelacakan."
        actions={
          <div className="flex items-center gap-2">
            <AdminStatusBadge tone={shippingMeta.tone} label={shippingMeta.label} />
            <Button variant="secondary" size="small" onClick={onPrintLabel}>
              <CubeSolid className="w-3.5 h-3.5" />
              Cetak Resi
            </Button>
            {showRequestPickup ? (
              <Button variant="primary" size="small" disabled={creatingShipment} onClick={onRequestPickup}>
                <TruckFast className="w-3.5 h-3.5" />
                {creatingShipment ? "Memproses..." : "Minta Pickup"}
              </Button>
            ) : null}
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="flex flex-col gap-1">
            <span style={{ color: "var(--id-text-muted)" }}>Kurir &amp; Layanan</span>
            <span className="font-semibold" style={{ color: "var(--id-heading)" }}>
              {order.courierLabel || "Belum ditetapkan"}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span style={{ color: "var(--id-text-muted)" }}>Nomor Resi</span>
            {order.waybillId ? (
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-semibold" style={{ color: "var(--id-heading)" }}>
                  {order.waybillId}
                </span>
                <Copy content={order.waybillId} variant="mini" />
              </div>
            ) : (
              <span style={{ color: "var(--id-text-muted)" }}>Belum diterbitkan</span>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <span style={{ color: "var(--id-text-muted)" }}>Riwayat Cetak Label</span>
            <span style={{ color: "var(--id-text)" }}>
              {order.interdispo && order.interdispo.label_print_count > 0
                ? `Dicetak ${order.interdispo.label_print_count}x (${formatDateTimeId(order.interdispo.label_printed_at)})`
                : "Belum pernah dicetak"}
            </span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--id-border)" }}>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h3 className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
              Ringkasan Pelacakan Terbaru
            </h3>
            {order.trackingUrl ? (
              <a
                href={order.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: "var(--id-primary)" }}
              >
                <span>Buka Tautan Pelacakan</span>
                <ArrowUpRightOnBox className="w-3.5 h-3.5" />
              </a>
            ) : null}
          </div>

          {latestTracking.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
              Belum ada pembaruan pelacakan kurir. Terbitkan resi atau klik &ldquo;Minta Pickup&rdquo;
              untuk memulai pengiriman.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {latestTracking.map((ev, idx) => (
                <div key={`${ev.updated_at}-${idx}`} className="flex items-start gap-2.5 text-xs">
                  <span
                    className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                    style={{ backgroundColor: idx === 0 ? "var(--id-teal)" : "var(--id-border)" }}
                  />
                  <div className="min-w-0">
                    <p className="font-medium" style={{ color: "var(--id-text)" }}>{ev.note}</p>
                    <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                      {formatDateTimeId(ev.updated_at)}
                      {ev.location ? ` • ${ev.location}` : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </AdminPanel>

      {/* 4. Riwayat & Aktivitas Pesanan */}
      <AdminPanel
        title="Riwayat & Aktivitas Pesanan"
        description="Kronologi status pesanan mulai dari pembuatan hingga penyelesaian."
      >
        {timeline.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
            Belum ada catatan aktivitas untuk pesanan ini.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {timeline.map((entry, idx) => (
              <div key={entry.id} className="flex items-start gap-3">
                <div className="flex flex-col items-center pt-1">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: entry.active ? "var(--id-primary)" : "var(--id-border)" }}
                  />
                  {idx < timeline.length - 1 ? (
                    <span className="w-0.5 h-6 mt-1" style={{ backgroundColor: "var(--id-border)" }} />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                      {entry.title}
                    </span>
                    <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                      {formatDateTimeId(entry.timestamp)}
                    </span>
                  </div>
                  {entry.detail ? (
                    <p className="text-xs mt-0.5" style={{ color: "var(--id-text-muted)" }}>
                      {entry.detail}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminPanel>
    </div>
  )
}
