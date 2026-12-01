import { DocumentText, XMark } from "../ui"
import type { ShipmentRecord } from "./types"

export interface TrackingDetailDrawerProps {
  shipment: ShipmentRecord
  onClose: () => void
}

export function TrackingDetailDrawer({
  shipment,
  onClose,
}: TrackingDetailDrawerProps) {
  return (
    <div
      className="w-full rounded-xl p-5 flex flex-col gap-4"
      style={{
        backgroundColor: "var(--id-surface)",
        border: "1px solid var(--id-primary)",
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <div
            className="flex items-center gap-2 text-xs font-semibold"
            style={{ color: "var(--id-teal)" }}
          >
            <DocumentText className="w-4 h-4" />
            <span>Riwayat Pelacakan Biteship</span>
          </div>
          <h2
            className="text-base font-bold mt-1"
            style={{ color: "var(--id-heading)" }}
          >
            {shipment.orderNumber} — {shipment.recipient}
          </h2>
          <p
            className="text-xs mt-0.5 font-mono"
            style={{ color: "var(--id-text-muted)" }}
          >
            {shipment.courier} ({shipment.service}) • Resi: {shipment.waybill}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg cursor-pointer"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
            color: "var(--id-text)",
          }}
          aria-label="Tutup pelacakan"
        >
          <XMark className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-col gap-3 pl-2">
        {shipment.timeline.map((event, idx) => (
          <div key={`${event.time}-${idx}`} className="flex items-start gap-3">
            <div className="flex flex-col items-center pt-1">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{
                  backgroundColor:
                    idx === 0 ? "var(--id-teal)" : "var(--id-border)",
                }}
              />
              {idx < shipment.timeline.length - 1 && (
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
                {event.time} • {event.location}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
