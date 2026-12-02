import { useMemo, useState } from "react"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  ShipmentTable,
  TrackingDetailModal,
  useAdminShipping,
} from "../../components/shipping"
import { ShippingLabelModal, type ShippingLabelData } from "../../components/shipping/shipping-label-modal"
import { openBatchPrintWindow } from "../../components/shipping/print-labels-html"
import { rbacFetch } from "../../lib/admin-access"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  CubeSolid,
  TruckFast,
} from "../../components/ui"
import { useAdminAccess } from "../../lib/admin-access"
import "../../styles/interdispo-admin.css"

function ShippingContent() {
  const { can } = useAdminAccess()
  const canDispatchPickup = can("action.dispatch_pickup")
  const [labelOrderId, setLabelOrderId] = useState<string | null>(null)
  const [batchPrinting, setBatchPrinting] = useState(false)
  const [batchDispatching, setBatchDispatching] = useState(false)
  const [batchNotice, setBatchNotice] = useState<{
    type: "success" | "warning" | "error"
    message: string
  } | null>(null)

  const {
    shipments,
    counts,
    shippingMode,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    loading,
    creatingOrderId,
    simulatingId,
    copiedId,
    selectedShipment,
    setSelectedShipmentId,
    feedback,
    clearFeedback,
    fetchShipments,
    handleCreateShipment,
    handleSimulateStep,
    handleCopyWaybill,
  } = useAdminShipping(canDispatchPickup)

  const handleBatchPrint = async (
    orderIds: string[],
    paperSize: "thermal" | "a4"
  ) => {
    if (orderIds.length === 0) return
    setBatchPrinting(true)
    try {
      const res = await rbacFetch("/admin/shipping/labels/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds, markPrinted: true }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        labels?: ShippingLabelData[]
      }
      if (res.ok && Array.isArray(data.labels) && data.labels.length > 0) {
        openBatchPrintWindow(data.labels, paperSize)
        await fetchShipments()
      }
    } finally {
      setBatchPrinting(false)
    }
  }

  const handleBatchCreateShipment = async (orderIds: string[]) => {
    if (orderIds.length === 0) return
    setBatchDispatching(true)
    setBatchNotice(null)
    try {
      const res = await rbacFetch("/admin/shipping/create-shipments/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        createdCount?: number
        failedCount?: number
        failed?: Array<{ orderId: string; message: string }>
        message?: string
      }
      if (!res.ok) {
        setBatchNotice({
          type: "error",
          message: data.message ?? "Gagal memproses request pickup massal.",
        })
        return
      }
      const okCount = data.createdCount ?? 0
      const failCount = data.failedCount ?? 0
      const firstErr = data.failed?.[0]?.message
      setBatchNotice({
        type: failCount > 0 ? "warning" : "success",
        message:
          failCount > 0
            ? `${okCount} resi berhasil dibuat, ${failCount} pesanan gagal diproses${firstErr ? ` (${firstErr})` : ""}.`
            : `${okCount} resi & jadwal pickup berhasil dibuat sekaligus.`,
      })
      await fetchShipments()
    } finally {
      setBatchDispatching(false)
    }
  }

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Perlu Resi",
        value: counts.awaiting_shipment,
        sub: "Pesanan siap diterbitkan resi",
        accent: "#d97706",
        icon: <CubeSolid className="w-4 h-4" />,
      },
      {
        label: "Menunggu Pickup",
        value: counts.confirmed,
        sub: "Menunggu kurir menjemput paket",
        accent: "var(--id-primary)",
        icon: <ClockSolid className="w-4 h-4" />,
      },
      {
        label: "Dalam Pengiriman",
        value: counts.in_transit,
        sub: "Sedang dilacak otomatis",
        accent: "var(--id-teal)",
        icon: <TruckFast className="w-4 h-4" />,
      },
      {
        label: "Terkirim",
        value: counts.delivered,
        sub: "Telah diterima pelanggan",
        accent: "#059669",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
    ],
    [counts]
  )

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Logistik & Pengiriman"
        badgeIcon={<TruckFast className="w-4 h-4" />}
        title="Pengiriman & Resi"
        subtitle="Buat resi, minta penjemputan kurir, dan pantau pengiriman secara real-time."
        actions={
          <>
            <span
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.14)",
                border: "1px solid rgba(255, 255, 255, 0.22)",
                color: "#ffffff",
              }}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  shippingMode === "live" ? "bg-emerald-400" : "bg-amber-300"
                }`}
              />
              {shippingMode === "live" ? "Mode Produksi" : "Mode Simulasi"}
            </span>
            <button
              type="button"
              onClick={() => void fetchShipments()}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.16)",
                border: "1px solid rgba(255, 255, 255, 0.28)",
                color: "#ffffff",
              }}
            >
              <ArrowPath className="w-3.5 h-3.5" />
              Sinkronkan
            </button>
          </>
        }
      />

      {!canDispatchPickup && (
        <AdminFeedbackBanner
          type="warning"
          message="Hanya lihat: Anda bisa memantau pengiriman, tetapi perlu izin “Minta Pickup Kurir & Cetak Label Massal” untuk membuat resi atau meminta pickup."
        />
      )}

      {batchNotice && (
        <AdminFeedbackBanner
          type={batchNotice.type}
          message={batchNotice.message}
          onClose={() => setBatchNotice(null)}
        />
      )}

      {feedback && (
        <AdminFeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={clearFeedback}
        />
      )}

      <AdminKpiStrip items={kpiItems} columns={4} />

      <ShipmentTable
        shipments={shipments}
        counts={counts}
        shippingMode={shippingMode}
        loading={loading}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        copiedId={copiedId}
        creatingOrderId={creatingOrderId}
        simulatingId={simulatingId}
        onCopyWaybill={handleCopyWaybill}
        onCreateShipment={handleCreateShipment}
        onSimulateStep={handleSimulateStep}
        onSelectShipment={setSelectedShipmentId}
        onPrintLabel={setLabelOrderId}
        onBatchPrint={handleBatchPrint}
        onBatchCreateShipment={handleBatchCreateShipment}
        batchPrinting={batchPrinting}
        batchDispatching={batchDispatching}
        canDispatchPickup={canDispatchPickup}
      />

      <TrackingDetailModal
        shipment={selectedShipment}
        shippingMode={shippingMode}
        canDispatchPickup={canDispatchPickup}
        simulatingId={simulatingId}
        onSimulateStep={handleSimulateStep}
        onClose={() => setSelectedShipmentId(null)}
      />

      <ShippingLabelModal
        orderId={labelOrderId}
        onClose={() => setLabelOrderId(null)}
        onPrinted={() => void fetchShipments()}
      />
    </div>
  )
}

export default function ShippingPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.shipping">
      <ShippingContent />
    </RoutePermissionGuard>
  )
}
