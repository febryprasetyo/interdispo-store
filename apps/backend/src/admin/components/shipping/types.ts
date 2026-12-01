export type ShipmentStatus =
  | "ready_pickup"
  | "pickup_requested"
  | "in_transit"
  | "delivered"
  | "issue"

export interface TrackingEvent {
  time: string
  location: string
  note: string
}

export interface ShipmentRecord {
  id: string
  orderNumber: string
  recipient: string
  city: string
  courier: string
  service: string
  waybill: string
  weightKg: number
  shippingCostIdr: number
  status: ShipmentStatus
  updatedAt: string
  coldChain: boolean
  timeline: TrackingEvent[]
}

export interface CourierChannel {
  name: string
  type: string
  sla: string
  active: boolean
}

export const SHIPMENT_STATUS_TABS = [
  { id: "all", label: "Semua" },
  { id: "ready_pickup", label: "Siap Pickup" },
  { id: "pickup_requested", label: "Menunggu Kurir" },
  { id: "in_transit", label: "In Transit" },
  { id: "delivered", label: "Terkirim" },
  { id: "issue", label: "Kendala" },
] as const

export const COURIER_FILTER_OPTIONS = [
  { value: "all", label: "Semua Kurir" },
  { value: "GoSend", label: "GoSend" },
  { value: "GrabExpress", label: "GrabExpress" },
  { value: "JNE", label: "JNE" },
  { value: "SiCepat", label: "SiCepat" },
  { value: "J&T Express", label: "J&T Express" },
] as const

export interface ShipmentStatusMeta {
  label: string
  bg: string
  border: string
  color: string
}

export function getShipmentStatusMeta(status: ShipmentStatus): ShipmentStatusMeta {
  switch (status) {
    case "ready_pickup":
      return {
        label: "Siap Pickup",
        bg: "rgba(217, 119, 6, 0.14)",
        border: "rgba(217, 119, 6, 0.35)",
        color: "#d97706",
      }
    case "pickup_requested":
      return {
        label: "Menunggu Kurir",
        bg: "rgba(1, 78, 162, 0.14)",
        border: "rgba(29, 114, 216, 0.35)",
        color: "var(--id-primary)",
      }
    case "in_transit":
      return {
        label: "Dalam Pengiriman",
        bg: "rgba(4, 137, 135, 0.14)",
        border: "rgba(4, 137, 135, 0.35)",
        color: "var(--id-teal)",
      }
    case "delivered":
      return {
        label: "Terkirim",
        bg: "rgba(16, 185, 129, 0.14)",
        border: "rgba(16, 185, 129, 0.35)",
        color: "#059669",
      }
    case "issue":
      return {
        label: "Kendala Kurir",
        bg: "rgba(220, 38, 38, 0.14)",
        border: "rgba(220, 38, 38, 0.35)",
        color: "#dc2626",
      }
  }
}
