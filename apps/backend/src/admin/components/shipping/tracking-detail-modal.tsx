import type { ProviderMode } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatDateTimeId, getStatusToneStyle } from "../../lib/format"
import { AdminModal, MapPin } from "../ui"
import {
  type AdminShippingItem,
  canSimulateStep,
  getShipmentStatusMeta,
} from "./types"

export interface TrackingDetailModalProps {
  shipment: AdminShippingItem | null
  shippingMode: ProviderMode
  canDispatchPickup: boolean
  simulatingId: string | null
  onSimulateStep: (shipment: AdminShippingItem) => void
  onClose: () => void
}

export function TrackingDetailModal({
  shipment,
  shippingMode,
  canDispatchPickup,
  simulatingId,
  onSimulateStep,
  onClose,
}: TrackingDetailModalProps) {
  if (!shipment) return null

  const dest = shipment.destination_snapshot
  const statusMeta = getShipmentStatusMeta(shipment.status)
  const badgeStyle = getStatusToneStyle(statusMeta.tone)
  const showSimulate = canSimulateStep(shipment, shippingMode)
  const isSimulating = simulatingId === (shipment.shipment_id ?? shipment.id)

  return (
    <AdminModal
      open={Boolean(shipment)}
      onClose={onClose}
      size="lg"
      title={`Pelacakan Pesanan ${shipment.display_id}`}
      subtitle={`${shipment.courier_name} (${shipment.service_name}) • Resi: ${shipment.waybill_id ?? "Belum diterbitkan"}`}
      footer={
        <>
          {showSimulate && (
            <button
              type="button"
              disabled={!canDispatchPickup || isSimulating}
              onClick={() => onSimulateStep(shipment)}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--id-badge-teal-bg)",
                border: "1px solid var(--id-badge-teal-border)",
                color: "var(--id-teal)",
              }}
            >
              {isSimulating ? "Memproses..." : "Simulasikan Progres Kurir"}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            Tutup
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div
          className="rounded-xl p-4 flex flex-col gap-2"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-sm font-bold"
              style={{ color: "var(--id-heading)" }}
            >
              {dest.recipientName} ({dest.recipientPhone})
            </span>
            <span
              className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold"
              style={badgeStyle}
            >
              {statusMeta.label}
            </span>
          </div>
          <div
            className="text-xs flex items-start gap-1.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              {[
                dest.streetAddress,
                dest.district,
                dest.city,
                dest.province,
                dest.postalCode,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          </div>
          {dest.pinpointNote && (
            <div
              className="text-[11px]"
              style={{ color: "var(--id-text-muted)" }}
            >
              Catatan alamat: {dest.pinpointNote}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <h3
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--id-text-muted)" }}
          >
            Riwayat Pelacakan
          </h3>
          {shipment.tracking_history.length === 0 ? (
            <p
              className="text-xs py-4 text-center rounded-lg"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                color: "var(--id-text-muted)",
              }}
            >
              Belum ada riwayat pelacakan. Klik &ldquo;Buat Resi &amp; Minta Pickup&rdquo; untuk memulai pengiriman.
            </p>
          ) : (
            <div className="flex flex-col gap-3 pl-2 max-h-72 overflow-y-auto pr-1">
              {shipment.tracking_history.map((event, idx) => (
                <div
                  key={`${event.updated_at}-${idx}`}
                  className="flex items-start gap-3"
                >
                  <div className="flex flex-col items-center pt-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          idx === 0 ? "var(--id-teal)" : "var(--id-border)",
                      }}
                    />
                    {idx < shipment.tracking_history.length - 1 && (
                      <span
                        className="w-0.5 h-8 mt-1"
                        style={{ backgroundColor: "var(--id-border)" }}
                      />
                    )}
                  </div>
                  <div className="flex flex-col">
                    <span
                      className="text-xs font-semibold"
                      style={{ color: "var(--id-text)" }}
                    >
                      {event.note}
                    </span>
                    <span
                      className="text-[11px] mt-0.5"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {formatDateTimeId(event.updated_at)}
                      {event.location ? ` • ${event.location}` : ""}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminModal>
  )
}
