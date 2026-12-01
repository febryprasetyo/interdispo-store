import { formatRupiah } from "../../lib/format"
import { MagnifyingGlass, MapPin } from "../ui"
import {
  COURIER_FILTER_OPTIONS,
  getShipmentStatusMeta,
  SHIPMENT_STATUS_TABS,
  type ShipmentRecord,
  type ShipmentStatus,
} from "./types"

export interface ShipmentTableProps {
  shipments: ShipmentRecord[]
  statusFilter: "all" | ShipmentStatus
  onStatusFilterChange: (status: "all" | ShipmentStatus) => void
  courierFilter: string
  onCourierFilterChange: (courier: string) => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  copiedId: string | null
  onCopyWaybill: (shipment: ShipmentRecord) => void
  onRequestPickup: (shipmentId: string) => void
  onSelectShipment: (shipmentId: string) => void
  canDispatchPickup?: boolean
}

export function ShipmentTable({
  shipments,
  statusFilter,
  onStatusFilterChange,
  courierFilter,
  onCourierFilterChange,
  searchQuery,
  onSearchQueryChange,
  copiedId,
  onCopyWaybill,
  onRequestPickup,
  onSelectShipment,
  canDispatchPickup = true,
}: ShipmentTableProps) {
  return (
    <div
      className="w-full rounded-xl overflow-hidden"
      style={{
        backgroundColor: "var(--id-surface)",
        border: "1px solid var(--id-border)",
      }}
    >
      <div
        className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
        style={{ borderBottom: "1px solid var(--id-border)" }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {SHIPMENT_STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStatusFilterChange(tab.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: active
                    ? "var(--id-primary)"
                    : "var(--id-surface-subtle)",
                  color: active ? "#ffffff" : "var(--id-text)",
                  border: `1px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
                }}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={courierFilter}
            onChange={(e) => onCourierFilterChange(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            {COURIER_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
            }}
          >
            <MagnifyingGlass className="w-3.5 h-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Cari resi, pesanan, klinik..."
              className="bg-transparent text-xs outline-none w-48"
              style={{ color: "var(--id-text)" }}
            />
          </div>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--id-border)" }}>
              <th className="py-3 px-4">Pesanan</th>
              <th className="py-3 px-4">Penerima &amp; Tujuan</th>
              <th className="py-3 px-4">Kurir &amp; Layanan</th>
              <th className="py-3 px-4">Nomor Resi</th>
              <th className="py-3 px-4">Ongkir</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {shipments.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-sm"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Tidak ada pengiriman yang cocok dengan filter saat ini.
                </td>
              </tr>
            ) : (
              shipments.map((shipment) => {
                const badge = getShipmentStatusMeta(shipment.status)
                return (
                  <tr
                    key={shipment.id}
                    style={{ borderBottom: "1px solid var(--id-border)" }}
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div
                        className="font-mono text-xs font-semibold"
                        style={{ color: "var(--id-heading)" }}
                      >
                        {shipment.orderNumber}
                      </div>
                      <div
                        className="text-[11px] mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        {shipment.updatedAt}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div
                        className="text-sm font-semibold"
                        style={{ color: "var(--id-text)" }}
                      >
                        {shipment.recipient}
                      </div>
                      <div
                        className="text-xs flex items-center gap-1 mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{shipment.city}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div
                        className="text-xs font-semibold"
                        style={{ color: "var(--id-text)" }}
                      >
                        {shipment.courier} — {shipment.service}
                      </div>
                      <div
                        className="text-[11px] mt-0.5 flex items-center gap-2"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        <span>{shipment.weightKg.toFixed(1)} kg</span>
                        {shipment.coldChain && (
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                            style={{
                              backgroundColor: "rgba(4, 137, 135, 0.14)",
                              color: "var(--id-teal)",
                            }}
                          >
                            Penanganan Khusus
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono text-xs font-medium"
                          style={{ color: "var(--id-text)" }}
                        >
                          {shipment.waybill}
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopyWaybill(shipment)}
                          className="px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer"
                          style={{
                            backgroundColor: "var(--id-surface-subtle)",
                            border: "1px solid var(--id-border)",
                            color: "var(--id-text-muted)",
                          }}
                        >
                          {copiedId === shipment.id ? "Disalin" : "Salin"}
                        </button>
                      </div>
                    </td>
                    <td
                      className="py-3.5 px-4 align-top font-mono text-xs font-semibold"
                      style={{ color: "var(--id-text)" }}
                    >
                      {formatRupiah(shipment.shippingCostIdr)}
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <span
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold"
                        style={{
                          backgroundColor: badge.bg,
                          border: `1px solid ${badge.border}`,
                          color: badge.color,
                        }}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-top text-right">
                      <div className="inline-flex items-center gap-2">
                        {shipment.status === "ready_pickup" && (
                          <button
                            type="button"
                            disabled={!canDispatchPickup}
                            title={
                              !canDispatchPickup
                                ? "Memerlukan izin action.dispatch_pickup"
                                : undefined
                            }
                            onClick={() => onRequestPickup(shipment.id)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                            style={{
                              backgroundColor: "var(--id-primary)",
                              color: "#ffffff",
                            }}
                          >
                            Request Pickup
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectShipment(shipment.id)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: "var(--id-surface-subtle)",
                            border: "1px solid var(--id-border)",
                            color: "var(--id-text)",
                          }}
                        >
                          Lacak
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
