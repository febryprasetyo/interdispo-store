import type {
  BiteshipShipmentDestinationSnapshot,
  BiteshipTrackingEvent,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { StatusTone } from "../../lib/format"

export type AdminShippingStatusFilter =
  | "all"
  | "awaiting_shipment"
  | "confirmed"
  | "in_transit"
  | "delivered"

export interface AdminShippingItem {
  id: string
  shipment_id: string | null
  order_id: string
  display_id: string
  provider_mode: ProviderMode
  biteship_order_id: string | null
  waybill_id: string | null
  courier_code: string
  courier_service_code: string
  courier_name: string
  service_name: string
  shipping_fee: number
  insurance_fee: number
  status: string
  payment_status: string
  area_id: string
  destination_snapshot: BiteshipShipmentDestinationSnapshot
  tracking_history: BiteshipTrackingEvent[]
  delivered_at: string | null
  created_at: string
  updated_at: string
  gross_amount: number
  item_count: number
  label_printed_at?: string | null
  label_print_count?: number
}

export interface AdminShippingCounts {
  all: number
  awaiting_shipment: number
  confirmed: number
  in_transit: number
  delivered: number
}

export interface AdminShippingListResponse {
  shipments: AdminShippingItem[]
  counts: AdminShippingCounts
  shippingMode: ProviderMode
  canSimulateErrors?: boolean
}

export const SHIPMENT_STATUS_TABS: Array<{
  id: AdminShippingStatusFilter
  label: string
}> = [
  { id: "all", label: "Semua" },
  { id: "awaiting_shipment", label: "Perlu Resi" },
  { id: "confirmed", label: "Menunggu Pickup" },
  { id: "in_transit", label: "Dalam Pengiriman" },
  { id: "delivered", label: "Terkirim" },
]

export interface ShipmentStatusMeta {
  label: string
  tone: StatusTone
}

export function getShipmentStatusMeta(status: string): ShipmentStatusMeta {
  switch (status) {
    case "awaiting_shipment":
      return { label: "Perlu Resi", tone: "warning" }
    case "confirmed":
      return { label: "Menunggu Pickup", tone: "info" }
    case "allocated":
      return { label: "Kurir Dialokasikan", tone: "info" }
    case "picking_up":
      return { label: "Menuju Pickup", tone: "info" }
    case "picked":
      return { label: "Paket Dijemput", tone: "success" }
    case "dropping_off":
      return { label: "Dalam Pengiriman", tone: "success" }
    case "delivered":
      return { label: "Terkirim", tone: "success" }
    case "returned":
      return { label: "Dikembalikan", tone: "danger" }
    case "cancelled":
      return { label: "Dibatalkan", tone: "danger" }
    default:
      return { label: status || "Tidak Diketahui", tone: "neutral" }
  }
}

export function canCreateShipment(item: AdminShippingItem): boolean {
  return item.status === "awaiting_shipment" || !item.shipment_id
}

export function canSimulateStep(
  item: AdminShippingItem,
  shippingMode: ProviderMode
): boolean {
  if (shippingMode !== "mock") return false
  if (!item.shipment_id) return false
  return !["delivered", "returned", "cancelled"].includes(item.status)
}
