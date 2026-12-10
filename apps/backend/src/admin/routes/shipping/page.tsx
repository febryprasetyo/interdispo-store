import { Button } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  ShipmentTable,
  TrackingDetailModal,
  useAdminShipping,
} from "../../components/shipping"
import { ShippingLabelModal, type ShippingLabelData } from "../../components/shipping/shipping-label-modal"
import { openBatchPrintWindow } from "../../components/shipping/print-labels-html"
import type {
  ShippingLabelPaperSize,
  ShippingLabelSettings,
} from "../../components/shipping/shipping-label-format"
import { rbacFetch, useAdminAccess } from "../../lib/admin-access"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
  AdminStatusBadge,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  CubeSolid,
  ToggleSwitch,
  TruckFast,
} from "../../components/ui"
import "../../styles/interdispo-admin.css"

function ShippingContent() {
  const { can } = useAdminAccess()
  const canDispatchPickup = can("action.dispatch_pickup")
  const [labelOrderId, setLabelOrderId] = useState<string | null>(null)
  const [batchPrinting, setBatchPrinting] = useState(false)
  const [batchDispatching, setBatchDispatching] = useState(false)
  const [batchNotice, setBatchNotice] = useState<{ type: "success" | "warning" | "error"; message: string } | null>(null)

  const {
    shipments,
    counts,
    shippingMode,
    canSimulateErrors,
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
    simulateInsufficientBalance,
    setSimulateInsufficientBalance,
    feedback,
    clearFeedback,
    fetchShipments,
    handleCreateShipment,
    handleSimulateStep,
    handleCopyWaybill,
  } = useAdminShipping(canDispatchPickup)

  const handleBatchPrint = async (orderIds: string[], paperSize: ShippingLabelPaperSize) => {
    if (orderIds.length === 0) return
    setBatchPrinting(true)
    setBatchNotice(null)
    try {
      const res = await rbacFetch("/admin/shipping/labels/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds, markPrinted: true }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        labels?: ShippingLabelData[]
        settings?: ShippingLabelSettings
        message?: string
      }
      if (!res.ok) {
        setBatchNotice({ type: "error", message: data.message ?? "Gagal menyiapkan label pengiriman massal." })
        return
      }
      if (Array.isArray(data.labels) && data.labels.length > 0) {
        openBatchPrintWindow(data.labels, paperSize, data.settings)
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
      const payload: { orderIds: string[]; simulateError?: "insufficient_balance" } = {
        orderIds,
      }
      if (canSimulateErrors && simulateInsufficientBalance) {
        payload.simulateError = "insufficient_balance"
      }
      const res = await rbacFetch("/admin/shipping/create-shipments/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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
            <AdminStatusBadge
              tone={shippingMode === "live" ? "success" : "warning"}
              label={shippingMode === "live" ? "Mode Produksi" : "Mode Simulasi"}
            />
            <Button variant="secondary" size="small" onClick={() => void fetchShipments()} disabled={loading}>
              <ArrowPath className="w-3.5 h-3.5" />
              Sinkronkan
            </Button>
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

      {canSimulateErrors && (
        <ToggleSwitch
          checked={simulateInsufficientBalance}
          onChange={setSimulateInsufficientBalance}
          label="Simulasi Saldo Deposit Biteship Kurang (402)"
          description="Saat aktif di lingkungan Sandbox / Simulasi, klik Buat Resi & Minta Pickup (satuan maupun massal) akan memicu error saldo Biteship tidak mencukupi tanpa menerbitkan resi."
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
