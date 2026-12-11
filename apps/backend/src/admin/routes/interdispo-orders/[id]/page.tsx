import { Button, toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import {
  canShipOrPrintOrder,
  formatPaymentChannel,
  getMidtransPaymentMeta,
  getOrderShippingMeta,
} from "../../../components/orders/interdispo-orders-helpers"
import {
  cancelOrderApi,
  createOrderShipmentApi,
  fetchOrderDetailApi,
  getCoreOrderStatusMeta,
  getPrimaryRefundablePayment,
  refundOrderPaymentApi,
  resolveOrderCustomerName,
  type OrderDetailRecord,
} from "../../../components/orders/order-api"
import { CancelOrderModal, RefundOrderModal } from "../../../components/orders/OrderActionModals"
import { OrderDetailSections } from "../../../components/orders/OrderDetailSections"
import { OrderDetailSidebar } from "../../../components/orders/OrderDetailSidebar"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import { ShippingLabelModal } from "../../../components/shipping/shipping-label-modal"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  AdminStatusBadge,
  ArchiveBox,
  ArrowLeft,
  ArrowUpRightOnBox,
  ArrowUturnLeft,
  CreditCard,
  CubeSolid,
  TruckFast,
  XMark,
} from "../../../components/ui"
import { useAdminAccess } from "../../../lib/admin-access"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah } from "../../../lib/format"
import "../../../styles/interdispo-admin.css"

function OrderDetailContent({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderDetailRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [labelOpen, setLabelOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [refundOpen, setRefundOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [creatingShipment, setCreatingShipment] = useState(false)

  const { can } = useAdminAccess()
  const canDispatchPickup = can("action.dispatch_pickup")
  const canApproveRefund = can("action.approve_refund")
  // Staf Gudang (module.shipping tanpa module.orders) membuka detail ini dari Antrean Pengiriman: hanya-baca
  const canManageOrders = can("module.orders")

  const fetchDetail = useCallback(async () => {
    if (!orderId) return
    setLoading(true)
    setLoadError(null)
    try {
      setOrder(await fetchOrderDetailApi(orderId))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat detail pesanan.")
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    void fetchDetail()
  }, [fetchDetail])

  const handleRequestPickup = useCallback(async () => {
    if (!order || creatingShipment) return
    setCreatingShipment(true)
    try {
      const res = await createOrderShipmentApi(order.id)
      toast.success(
        res.waybill_id
          ? `Resi ${res.waybill_id} berhasil diterbitkan dan permintaan pickup dibuat.`
          : "Permintaan pickup dan pembuatan resi berhasil diproses."
      )
      await fetchDetail()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat resi dan meminta pickup.")
    } finally {
      setCreatingShipment(false)
    }
  }, [order, creatingShipment, fetchDetail])

  const handleCancelOrder = useCallback(async () => {
    if (!order) return
    setSubmitting(true)
    try {
      await cancelOrderApi(order.id)
      setCancelOpen(false)
      toast.success(`Pesanan ${order.displayId} berhasil dibatalkan.`)
      await fetchDetail()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membatalkan pesanan.")
    } finally {
      setSubmitting(false)
    }
  }, [order, fetchDetail])

  const handleRefundSubmit = useCallback(
    async (payload: { paymentId: string; amount: number; note?: string }) => {
      setSubmitting(true)
      try {
        await refundOrderPaymentApi(payload.paymentId, { amount: payload.amount, note: payload.note })
        setRefundOpen(false)
        toast.success(`Refund sebesar ${formatRupiah(payload.amount)} berhasil diproses.`)
        await fetchDetail()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Gagal memproses refund.")
      } finally {
        setSubmitting(false)
      }
    },
    [fetchDetail]
  )

  const refundableTarget = useMemo(() => getPrimaryRefundablePayment(order), [order])
  const orderMeta = getCoreOrderStatusMeta(order?.status)
  const paymentMeta = getMidtransPaymentMeta(order?.paymentStatus)
  const shippingMeta = getOrderShippingMeta(order?.interdispo?.shipping_status)
  const isCanceled = (order?.status ?? "").toLowerCase() === "canceled"
  const canShipOrPrint = Boolean(order && canShipOrPrintOrder(order.paymentStatus, order.status))
  const showPickupButton = Boolean(canShipOrPrint && !order?.waybillId && canDispatchPickup)

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    if (!order) return []
    const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0)
    return [
      { label: "Total Pesanan", value: formatRupiah(order.total), sub: `Mata uang ${order.currencyCode}`, icon: <CreditCard className="w-4 h-4" /> },
      { label: "Status Pembayaran", value: paymentMeta.label, sub: formatPaymentChannel(order.interdispo?.payment_channel), icon: <CreditCard className="w-4 h-4" /> },
      { label: "Status Pengiriman", value: shippingMeta.label, sub: order.courierLabel || "Kurir belum ditetapkan", icon: <TruckFast className="w-4 h-4" /> },
      { label: "Jumlah Item", value: `${totalUnits} unit`, sub: `${order.items.length} jenis produk`, icon: <ArchiveBox className="w-4 h-4" /> },
    ]
  }, [order, paymentMeta.label, shippingMeta.label])

  const actionGroups = useMemo<AdminActionMenuGroup[]>(() => {
    if (!order) return []
    return [
      {
        actions: [
          ...(canApproveRefund && refundableTarget
            ? [{ label: "Proses Refund", icon: <ArrowUturnLeft className="w-4 h-4" />, onClick: () => setRefundOpen(true) }]
            : []),
          ...(canManageOrders
            ? [{ label: "Buka Tampilan Lanjutan", icon: <ArrowUpRightOnBox className="w-4 h-4" />, onClick: () => navigateAdmin(`/app/orders/${encodeURIComponent(order.id)}`) }]
            : []),
        ],
      },
      ...(canManageOrders
        ? [
            {
              actions: [
                { label: "Batalkan Pesanan", icon: <XMark className="w-4 h-4" />, danger: true, disabled: isCanceled, onClick: () => setCancelOpen(true) },
              ],
            },
          ]
        : []),
    ].filter((group) => group.actions.length > 0)
  }, [order, canApproveRefund, canManageOrders, refundableTarget, isCanceled])

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title={order ? `Pesanan ${order.displayId}` : "Detail Pesanan"}
        subtitle={order ? `${resolveOrderCustomerName(order)} • Dibuat ${formatDateTimeId(order.createdAt)}` : "Memuat rincian pesanan..."}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="transparent"
              size="small"
              onClick={() => navigateAdmin(canManageOrders ? "/app/interdispo-orders" : "/app/shipping")}
            >
              <ArrowLeft className="w-4 h-4" />
              {canManageOrders ? "Daftar Pesanan" : "Antrean Pengiriman"}
            </Button>
            {order ? (
              <>
                {canShipOrPrint ? (
                  <Button variant="secondary" size="small" onClick={() => setLabelOpen(true)}>
                    <CubeSolid className="w-4 h-4" />
                    Cetak Resi
                  </Button>
                ) : null}
                {showPickupButton ? (
                  <Button variant="primary" size="small" disabled={creatingShipment} onClick={() => void handleRequestPickup()}>
                    <TruckFast className="w-4 h-4" />
                    {creatingShipment ? "Memproses..." : "Minta Pickup"}
                  </Button>
                ) : null}
                <AdminActionMenu ariaLabel="Aksi pesanan" groups={actionGroups} />
              </>
            ) : null}
          </div>
        }
      />

      {order ? (
        <div className="flex flex-wrap items-center gap-2 -mt-2">
          <AdminStatusBadge tone={orderMeta.tone} label={`Pesanan: ${orderMeta.label}`} />
          <AdminStatusBadge tone={paymentMeta.tone} label={`Pembayaran: ${paymentMeta.label}`} />
          <AdminStatusBadge tone={shippingMeta.tone} label={`Pengiriman: ${shippingMeta.label}`} />
        </div>
      ) : null}

      {loadError ? <AdminFeedbackBanner type="error" message={loadError} onClose={() => setLoadError(null)} /> : null}

      {loading && !order ? (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6 flex flex-col gap-3">
          <AdminSkeleton height={24} width="35%" />
          <AdminSkeleton height={16} width="65%" />
          <AdminSkeleton height={16} width="50%" />
        </div>
      ) : order ? (
        <>
          <AdminKpiStrip items={kpiItems} columns={4} />
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
            <div className="xl:col-span-2">
              <OrderDetailSections
                order={order}
                canDispatchPickup={canDispatchPickup}
                creatingShipment={creatingShipment}
                onPrintLabel={() => setLabelOpen(true)}
                onRequestPickup={() => void handleRequestPickup()}
              />
            </div>
            <div className="xl:col-span-1">
              <OrderDetailSidebar order={order} />
            </div>
          </div>
        </>
      ) : null}

      <ShippingLabelModal orderId={labelOpen && order ? order.id : null} onClose={() => setLabelOpen(false)} onPrinted={() => void fetchDetail()} />
      <CancelOrderModal open={cancelOpen} displayId={order?.displayId ?? ""} loading={submitting} onClose={() => setCancelOpen(false)} onConfirm={handleCancelOrder} />
      <RefundOrderModal open={refundOpen} displayId={order?.displayId ?? ""} target={refundableTarget} loading={submitting} onClose={() => setRefundOpen(false)} onSubmit={handleRefundSubmit} />
    </div>
  )
}

export default function InterdispoOrderDetailPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() ?? "" : ""
  return (
    <RoutePermissionGuard requiredPermission="module.orders" alternativePermissions={["module.shipping"]}>
      <OrderDetailContent orderId={params.id || fallbackId} />
    </RoutePermissionGuard>
  )
}
