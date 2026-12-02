import { defineRouteConfig } from "@medusajs/admin-sdk"
import { type ComponentType, useCallback, useEffect, useMemo, useState } from "react"
import {
  EMPTY_ORDER_COUNTS,
  formatOrderDisplayId,
  formatPaymentChannel,
  getMidtransPaymentMeta,
  getOrderShippingMeta,
  type InterdispoOrderCounts,
  type InterdispoOrderItem,
  type InterdispoOrdersListResponse,
  type InterdispoPaymentFilter,
  PAYMENT_FILTER_TABS,
} from "../../components/orders/interdispo-orders-helpers"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import { ShippingLabelModal } from "../../components/shipping/shipping-label-modal"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
  ArrowPath,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  ClockSolid,
  CreditCard,
  CubeSolid,
  DocumentText,
  MagnifyingGlass,
  SectionCard,
  TruckFast,
} from "../../components/ui"
import { rbacFetch } from "../../lib/admin-access"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah, getStatusToneStyle } from "../../lib/format"
import "../../styles/interdispo-admin.css"

export const config = defineRouteConfig({
  label: "Pesanan Toko",
  icon: DocumentText as ComponentType,
})

function InterdispoOrdersContent() {
  const [orders, setOrders] = useState<InterdispoOrderItem[]>([])
  const [counts, setCounts] = useState<InterdispoOrderCounts>(EMPTY_ORDER_COUNTS)
  const [paymentFilter, setPaymentFilter] = useState<InterdispoPaymentFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null)
  const [labelOrderId, setLabelOrderId] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (debouncedQuery) {
        params.set("q", debouncedQuery)
      }
      if (paymentFilter !== "all") {
        params.set("payment_status", paymentFilter)
      }
      const qs = params.toString()
      const res = await rbacFetch(`/admin/orders/interdispo${qs ? `?${qs}` : ""}`)
      const data = (await res.json().catch(() => ({}))) as Partial<InterdispoOrdersListResponse> & {
        message?: string
      }
      if (!res.ok) {
        throw new Error(data.message ?? "Gagal memuat daftar pesanan toko.")
      }
      setOrders(Array.isArray(data.orders) ? data.orders : [])
      setCounts(data.counts ?? EMPTY_ORDER_COUNTS)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar pesanan toko.")
    } finally {
      setLoading(false)
    }
  }, [debouncedQuery, paymentFilter])

  useEffect(() => {
    void fetchOrders()
  }, [fetchOrders])

  const handleCopyWaybill = async (order: InterdispoOrderItem) => {
    if (!order.waybill_id || typeof navigator === "undefined" || !navigator.clipboard) {
      return
    }
    try {
      await navigator.clipboard.writeText(order.waybill_id)
      const key = order.order_id || String(order.display_id)
      setCopiedOrderId(key)
      window.setTimeout(() => {
        setCopiedOrderId((prev) => (prev === key ? null : prev))
      }, 1500)
    } catch {
      // Clipboard blocked by browser policy
    }
  }

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Total Pesanan",
        value: counts.all,
        sub: "Seluruh pesanan storefront",
        accent: "var(--id-primary)",
        icon: <DocumentText className="w-4 h-4" />,
      },
      {
        label: "Pembayaran Lunas",
        value: counts.paid,
        sub: "Pembayaran sudah terkonfirmasi",
        accent: "var(--id-teal)",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Menunggu Bayar",
        value: counts.pending,
        sub: "Menunggu penyelesaian pelanggan",
        accent: "#d97706",
        icon: <ClockSolid className="w-4 h-4" />,
      },
      {
        label: "Perlu Dikirim",
        value: counts.awaiting_shipment,
        sub: `${counts.shipped} dalam pengiriman / terkirim`,
        accent: "#059669",
        icon: <TruckFast className="w-4 h-4" />,
      },
    ],
    [counts]
  )

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Operasional Pesanan"
        badgeIcon={<CreditCard className="w-4 h-4" />}
        title="Pesanan Toko"
        subtitle="Pantau pembayaran dan pengiriman, lalu cetak resi pesanan dalam satu halaman."
        actions={
          <button
            type="button"
            onClick={() => void fetchOrders()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.16)",
              border: "1px solid rgba(255, 255, 255, 0.28)",
              color: "#ffffff",
            }}
          >
            <ArrowPath className="w-3.5 h-3.5" />
            Muat Ulang
          </button>
        }
      />

      {error && (
        <AdminFeedbackBanner
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      <AdminKpiStrip items={kpiItems} loading={loading && orders.length === 0} columns={4} />

      <SectionCard
        title="Daftar Pesanan"
        subtitle="Status pembayaran dan pengiriman diperbarui otomatis."
        actions={
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
            }}
          >
            <MagnifyingGlass className="w-3.5 h-3.5 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari ID pesanan, pelanggan, resi..."
              className="bg-transparent text-xs outline-none w-56"
              style={{ color: "var(--id-text)" }}
            />
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {PAYMENT_FILTER_TABS.map((tab) => {
            const active = paymentFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPaymentFilter(tab.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: active
                    ? "var(--id-primary)"
                    : "var(--id-surface-subtle)",
                  color: active ? "#ffffff" : "var(--id-text)",
                  border: `1px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
                }}
              >
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className="text-xs"
                style={{
                  borderBottom: "1px solid var(--id-border)",
                  color: "var(--id-text-muted)",
                }}
              >
                <th className="py-3 px-3 font-semibold">Pesanan</th>
                <th className="py-3 px-3 font-semibold">Pelanggan</th>
                <th className="py-3 px-3 font-semibold">Total</th>
                <th className="py-3 px-3 font-semibold">Pembayaran</th>
                <th className="py-3 px-3 font-semibold">Pengiriman</th>
                <th className="py-3 px-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm"
                    style={{ color: "var(--id-text-muted)" }}
                  >
                    Memuat data pesanan toko...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm"
                    style={{ color: "var(--id-text-muted)" }}
                  >
                    Tidak ada pesanan yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const orderId = order.order_id || order.id || ""
                  const paymentMeta = getMidtransPaymentMeta(order.payment_status)
                  const shippingMeta = getOrderShippingMeta(order.shipping_status)
                  const displayId = formatOrderDisplayId(order.display_id, orderId)
                  const isCopied = copiedOrderId === (orderId || String(order.display_id))

                  return (
                    <tr
                      key={orderId || displayId}
                      className="text-xs transition-colors"
                      style={{ borderBottom: "1px solid var(--id-border)" }}
                    >
                      <td className="py-3.5 px-3 align-top">
                        <button
                          type="button"
                          onClick={() => {
                            if (orderId) navigateAdmin(`/app/orders/${orderId}`)
                          }}
                          className="font-mono font-bold hover:underline cursor-pointer text-left"
                          style={{ color: "var(--id-primary)" }}
                        >
                          {displayId}
                        </button>
                        {order.midtrans_order_id && (
                          <div
                            className="font-mono text-[11px] mt-0.5 truncate max-w-[180px]"
                            style={{ color: "var(--id-text-muted)" }}
                            title={order.midtrans_order_id}
                          >
                            {order.midtrans_order_id}
                          </div>
                        )}
                        <div
                          className="text-[11px] mt-0.5"
                          style={{ color: "var(--id-text-muted)" }}
                        >
                          {formatDateTimeId(order.created_at)}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <div
                          className="font-semibold"
                          style={{ color: "var(--id-heading)" }}
                        >
                          {order.customer_name || "Pelanggan Tamu"}
                        </div>
                        <div
                          className="text-[11px] mt-0.5"
                          style={{ color: "var(--id-text-muted)" }}
                        >
                          {order.customer_email || "—"}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-top font-mono font-semibold whitespace-nowrap">
                        <span style={{ color: "var(--id-heading)" }}>
                          {formatRupiah(Number(order.gross_amount || 0))}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                          style={getStatusToneStyle(paymentMeta.tone)}
                        >
                          {paymentMeta.label}
                        </span>
                        <div
                          className="text-[11px] mt-1 font-medium"
                          style={{ color: "var(--id-text-muted)" }}
                        >
                          {formatPaymentChannel(order.payment_channel)}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                            style={getStatusToneStyle(shippingMeta.tone)}
                          >
                            {shippingMeta.label}
                          </span>
                          {order.label_print_count > 0 && (
                            <span
                              className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium"
                              style={{
                                backgroundColor: "var(--id-surface-subtle)",
                                border: "1px solid var(--id-border)",
                                color: "var(--id-text-muted)",
                              }}
                              title={
                                order.label_printed_at
                                  ? `Terakhir dicetak: ${formatDateTimeId(order.label_printed_at)}`
                                  : undefined
                              }
                            >
                              Dicetak {order.label_print_count}x
                            </span>
                          )}
                        </div>
                        <div
                          className="text-[11px] mt-1"
                          style={{ color: "var(--id-text-muted)" }}
                        >
                          {order.courier_name
                            ? `${order.courier_name}${order.service_name ? ` • ${order.service_name}` : ""}`
                            : "Kurir belum ditetapkan"}
                        </div>
                        {order.waybill_id && (
                          <div className="mt-1 flex items-center gap-1.5">
                            <span
                              className="font-mono text-[11px] font-semibold"
                              style={{ color: "var(--id-text)" }}
                            >
                              {order.waybill_id}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyWaybill(order)}
                              className="text-[10px] font-semibold px-1.5 py-0.5 rounded cursor-pointer"
                              style={{
                                backgroundColor: "var(--id-tint)",
                                color: "var(--id-primary)",
                                border: "1px solid var(--id-badge-blue-border)",
                              }}
                            >
                              {isCopied ? "Disalin" : "Salin"}
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 align-top text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={!orderId}
                            onClick={() => {
                              if (orderId) setLabelOrderId(orderId)
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                            style={{
                              backgroundColor: "var(--id-primary)",
                              color: "#ffffff",
                            }}
                          >
                            <CubeSolid className="w-3.5 h-3.5" />
                            Cetak Resi
                          </button>

                          {orderId && (
                            <button
                              type="button"
                              onClick={() => navigateAdmin(`/app/orders/${orderId}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                              style={{
                                backgroundColor: "var(--id-surface-subtle)",
                                border: "1px solid var(--id-border)",
                                color: "var(--id-text)",
                              }}
                            >
                              <span>Detail</span>
                              <ArrowUpRightOnBox className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <ShippingLabelModal
        orderId={labelOrderId}
        onClose={() => setLabelOrderId(null)}
        onPrinted={() => void fetchOrders()}
      />
    </div>
  )
}

export default function InterdispoOrdersPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.orders">
      <InterdispoOrdersContent />
    </RoutePermissionGuard>
  )
}
