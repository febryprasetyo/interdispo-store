import { useMemo, useState } from "react"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import { CourierChannelsCard } from "../../components/shipping/courier-channels-card"
import {
  COURIER_CHANNELS,
  INITIAL_SHIPMENTS,
} from "../../components/shipping/mock-shipments"
import { ShipmentTable } from "../../components/shipping/shipment-table"
import { TrackingDetailDrawer } from "../../components/shipping/tracking-detail-drawer"
import type {
  ShipmentRecord,
  ShipmentStatus,
} from "../../components/shipping/types"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  type AdminKpiItem,
  AdminPageHeader,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  ExclamationCircleSolid,
  TruckFast,
} from "../../components/ui"
import { useAdminAccess } from "../../lib/admin-access"
import "../../styles/interdispo-admin.css"

function ShippingContent() {
  const { can } = useAdminAccess()
  const canDispatchPickup = can("action.dispatch_pickup")
  const [shipments, setShipments] =
    useState<ShipmentRecord[]>(INITIAL_SHIPMENTS)
  const [statusFilter, setStatusFilter] = useState<"all" | ShipmentStatus>("all")
  const [courierFilter, setCourierFilter] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(
    null
  )
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev))
    }, 3500)
  }

  const handleCopyWaybill = async (shipment: ShipmentRecord) => {
    try {
      await navigator.clipboard.writeText(shipment.waybill)
      setCopiedId(shipment.id)
      showToast(`Nomor resi ${shipment.waybill} berhasil disalin.`)
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === shipment.id ? null : prev))
      }, 2000)
    } catch {
      showToast(`Resi: ${shipment.waybill}`)
    }
  }

  const handleRequestPickup = (shipmentId: string) => {
    if (!canDispatchPickup) {
      showToast(
        "Anda tidak memiliki izin action.dispatch_pickup untuk menjadwalkan pickup."
      )
      return
    }
    setShipments((prev) =>
      prev.map((item) => {
        if (item.id !== shipmentId) return item
        return {
          ...item,
          status: "pickup_requested",
          updatedAt: "Baru saja",
          timeline: [
            {
              time: "Baru saja",
              location: "Gudang Pusat Surabaya (60111)",
              note: "Permintaan pickup dikirim ke kurir via Biteship API (simulasi Fase 2).",
            },
            ...item.timeline,
          ],
        }
      })
    )
    showToast("Permintaan pickup Biteship berhasil dijadwalkan.")
  }

  const counts = useMemo(
    () => ({
      ready: shipments.filter(
        (s) => s.status === "ready_pickup" || s.status === "pickup_requested"
      ).length,
      inTransit: shipments.filter((s) => s.status === "in_transit").length,
      delivered: shipments.filter((s) => s.status === "delivered").length,
      issue: shipments.filter((s) => s.status === "issue").length,
    }),
    [shipments]
  )

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Siap / Menunggu Pickup",
        value: counts.ready,
        sub: "Jadwal pickup kurir hari ini",
        accent: "#d97706",
        icon: <ClockSolid className="w-4 h-4" />,
      },
      {
        label: "Dalam Pengiriman",
        value: counts.inTransit,
        sub: "Aktif dilacak via Biteship",
        accent: "var(--id-teal)",
        icon: <TruckFast className="w-4 h-4" />,
      },
      {
        label: "Terkirim (7 Hari)",
        value: counts.delivered,
        sub: "POD diterima fasilitas kesehatan",
        accent: "#059669",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Kendala Kurir",
        value: counts.issue,
        sub: "Perlu tindak lanjut tim logistik",
        accent: "#dc2626",
        icon: <ExclamationCircleSolid className="w-4 h-4" />,
      },
    ],
    [counts]
  )

  const filteredShipments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return shipments.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false
      if (courierFilter !== "all" && item.courier !== courierFilter) return false
      if (!q) return true
      return (
        item.orderNumber.toLowerCase().includes(q) ||
        item.recipient.toLowerCase().includes(q) ||
        item.waybill.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q)
      )
    })
  }, [shipments, statusFilter, courierFilter, searchQuery])

  const selectedShipment = useMemo(
    () => shipments.find((s) => s.id === selectedShipmentId) ?? null,
    [shipments, selectedShipmentId]
  )

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Logistik & Ekspedisi Medis • Biteship"
        badgeIcon={<TruckFast className="w-4 h-4" />}
        title="Pengiriman & Resi"
        subtitle="Kelola permintaan pickup, cetak resi pengiriman, dan pantau pelacakan kurir real-time dari Gudang Pusat Surabaya (60111)."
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
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Biteship Sandbox • Siap Integrasi Fase 2
            </span>
            <button
              type="button"
              onClick={() =>
                showToast("Sinkronisasi status resi Biteship selesai.")
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.16)",
                border: "1px solid rgba(255, 255, 255, 0.28)",
                color: "#ffffff",
              }}
            >
              <ArrowPath className="w-3.5 h-3.5" />
              Sinkronkan Resi
            </button>
          </>
        }
      />

      {toastMessage && (
        <AdminFeedbackBanner
          type="info"
          message={toastMessage}
          onClose={() => setToastMessage(null)}
        />
      )}

      <AdminKpiStrip items={kpiItems} columns={4} />

      <ShipmentTable
        shipments={filteredShipments}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        courierFilter={courierFilter}
        onCourierFilterChange={setCourierFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        copiedId={copiedId}
        onCopyWaybill={handleCopyWaybill}
        onRequestPickup={handleRequestPickup}
        onSelectShipment={setSelectedShipmentId}
        canDispatchPickup={canDispatchPickup}
      />

      {selectedShipment && (
        <TrackingDetailDrawer
          shipment={selectedShipment}
          onClose={() => setSelectedShipmentId(null)}
        />
      )}

      <CourierChannelsCard channels={COURIER_CHANNELS} />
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
