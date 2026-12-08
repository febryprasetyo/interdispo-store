import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useCallback, useEffect, useState } from "react"
import {
  formatPaymentChannel,
  getMidtransPaymentMeta,
  getOrderShippingMeta,
  type InterdispoOrderItem,
} from "../components/orders/interdispo-orders-helpers"
import { OrderPointsCard } from "../components/loyalty/OrderPointsCard"
import { OrderEmailNotificationCard } from "../components/orders/order-email-notification-card"
import { ShippingLabelModal } from "../components/shipping/shipping-label-modal"
import {
  ArrowPath,
  CreditCard,
  CubeSolid,
  SpinnerIcon,
  TruckFast,
} from "../components/ui"
import { rbacFetch } from "../lib/admin-access"
import { formatDateTimeId, formatRupiah, getStatusToneStyle } from "../lib/format"

interface OrderWidgetData {
  id?: string
  display_id?: string | number
}

export const config = defineWidgetConfig({
  zone: "order.details.side.before",
})

export default function OrderInterdispoStatusWidget({
  data,
}: {
  data?: OrderWidgetData
}) {
  const lookupId = data?.id || (data?.display_id !== undefined ? String(data.display_id) : "")
  const [order, setOrder] = useState<InterdispoOrderItem | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [labelOrderId, setLabelOrderId] = useState<string | null>(null)

  const fetchDetail = useCallback(async () => {
    if (!lookupId) return
    setLoading(true)
    setError(null)
    try {
      const res = await rbacFetch(`/admin/orders/interdispo/${encodeURIComponent(lookupId)}`)
      const payload = (await res.json().catch(() => ({}))) as {
        order?: InterdispoOrderItem
        message?: string
      } & Partial<InterdispoOrderItem>

      if (res.status === 404) {
        setOrder(null)
        return
      }
      if (!res.ok) {
        throw new Error(payload.message ?? "Gagal memuat status pembayaran & resi.")
      }

      const resolved = payload.order ?? (payload.order_id || payload.id ? (payload as InterdispoOrderItem) : null)
      setOrder(resolved)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat status pesanan.")
    } finally {
      setLoading(false)
    }
  }, [lookupId])

  useEffect(() => {
    void fetchDetail()
  }, [fetchDetail])

  const handleCopyWaybill = async () => {
    if (!order?.waybill_id || typeof navigator === "undefined" || !navigator.clipboard) {
      return
    }
    try {
      await navigator.clipboard.writeText(order.waybill_id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard blocked by browser policy
    }
  }

  const effectiveOrderId = order?.order_id || order?.id || data?.id || ""
  const paymentMeta = getMidtransPaymentMeta(order?.payment_status)
  const shippingMeta = getOrderShippingMeta(order?.shipping_status)

  return (
    <div
      className="rounded-xl border p-5 shadow-sm space-y-4"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
        color: "var(--id-text)",
      }}
    >
      <div
        className="flex items-center justify-between pb-3 border-b"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex" style={{ color: "var(--id-primary)" }}>
            <CreditCard className="w-4 h-4" />
          </span>
          <h3
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--id-heading)" }}
          >
            Status Pembayaran &amp; Resi
          </h3>
        </div>
        <button
          type="button"
          onClick={() => void fetchDetail()}
          disabled={loading || !lookupId}
          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md cursor-pointer disabled:opacity-50"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
            color: "var(--id-text-muted)",
          }}
        >
          <ArrowPath className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          Sinkronkan
        </button>
      </div>

      {loading && !order ? (
        <div
          className="py-4 flex items-center justify-center gap-2 text-xs"
          style={{ color: "var(--id-text-muted)" }}
        >
          <SpinnerIcon className="w-3.5 h-3.5 animate-spin" />
          <span>Memuat data transaksi...</span>
        </div>
      ) : error ? (
        <div
          className="rounded-lg border px-3 py-2.5 text-xs"
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.08)",
            borderColor: "rgba(239, 68, 68, 0.3)",
            color: "#ef4444",
          }}
        >
          {error}
        </div>
      ) : !order ? (
        <div
          className="rounded-lg border px-3 py-2.5 text-xs"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text-muted)",
          }}
        >
          Belum ada data pembayaran atau pengiriman untuk pesanan ini.
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          <div
            className="rounded-lg border p-3 space-y-2"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: "var(--id-text-muted)" }}>Pembayaran</span>
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold"
                style={getStatusToneStyle(paymentMeta.tone)}
              >
                {paymentMeta.label}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span style={{ color: "var(--id-text-muted)" }}>Kanal</span>
              <span className="font-semibold" style={{ color: "var(--id-text)" }}>
                {formatPaymentChannel(order.payment_channel)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span style={{ color: "var(--id-text-muted)" }}>Nominal</span>
              <span className="font-mono font-semibold" style={{ color: "var(--id-heading)" }}>
                {formatRupiah(Number(order.gross_amount || 0))}
              </span>
            </div>

            {order.midtrans_order_id && (
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span style={{ color: "var(--id-text-muted)" }}>ID Transaksi</span>
                <span
                  className="font-mono truncate max-w-[160px]"
                  style={{ color: "var(--id-text)" }}
                  title={order.midtrans_order_id}
                >
                  {order.midtrans_order_id}
                </span>
              </div>
            )}
          </div>

          <div
            className="rounded-lg border p-3 space-y-2"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" style={{ color: "var(--id-text-muted)" }}>
                <span className="inline-flex" style={{ color: "var(--id-primary)" }}>
                  <TruckFast className="w-3.5 h-3.5" />
                </span>
                <span>Pengiriman</span>
              </div>
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold"
                style={getStatusToneStyle(shippingMeta.tone)}
              >
                {shippingMeta.label}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span style={{ color: "var(--id-text-muted)" }}>Kurir</span>
              <span
                className="font-medium truncate max-w-[170px]"
                style={{ color: "var(--id-text)" }}
              >
                {order.courier_name
                  ? `${order.courier_name}${order.service_name ? ` • ${order.service_name}` : ""}`
                  : "Belum ditetapkan"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span style={{ color: "var(--id-text-muted)" }}>Nomor Resi</span>
              {order.waybill_id ? (
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-semibold" style={{ color: "var(--id-text)" }}>
                    {order.waybill_id}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyWaybill()}
                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded cursor-pointer"
                    style={{
                      backgroundColor: "var(--id-tint)",
                      color: "var(--id-primary)",
                      border: "1px solid var(--id-badge-blue-border)",
                    }}
                  >
                    {copied ? "Disalin" : "Salin"}
                  </button>
                </div>
              ) : (
                <span style={{ color: "var(--id-text-muted)" }}>Belum terbit</span>
              )}
            </div>

            {order.label_print_count > 0 && (
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span style={{ color: "var(--id-text-muted)" }}>Riwayat Cetak</span>
                <span style={{ color: "var(--id-text)" }}>
                  {order.label_print_count}x
                  {order.label_printed_at
                    ? ` (${formatDateTimeId(order.label_printed_at)})`
                    : ""}
                </span>
              </div>
            )}
          </div>

          <OrderPointsCard points={order.points} />

          <button
            type="button"
            disabled={!effectiveOrderId}
            onClick={() => {
              if (effectiveOrderId) setLabelOrderId(effectiveOrderId)
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              backgroundColor: "var(--id-primary)",
              color: "#ffffff",
            }}
          >
            <CubeSolid className="w-3.5 h-3.5" />
            Cetak Resi
          </button>
        </div>
      )}

      <ShippingLabelModal
        orderId={labelOrderId}
        onClose={() => setLabelOrderId(null)}
        onPrinted={() => void fetchDetail()}
      />

      {effectiveOrderId ? (
        <OrderEmailNotificationCard
          orderId={effectiveOrderId}
          paymentStatus={order?.payment_status ?? null}
        />
      ) : null}
    </div>
  )
}
