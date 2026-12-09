import type {
  BiteshipShipmentDestinationSnapshot,
  BiteshipTrackingEvent,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getShippingMode } from "../providers/biteship"
import type { AdminShippingItem } from "./types"

export interface AdminShippingJoinedRow {
  order_id: string
  display_id: string
  payment_status: string
  order_created_at: Date | string
  order_updated_at: Date | string
  order_metadata: Record<string, unknown> | null
  addr_first_name: string | null
  addr_last_name: string | null
  addr_phone: string | null
  addr_address_1: string | null
  addr_address_2: string | null
  addr_city: string | null
  addr_province: string | null
  addr_postal_code: string | null
  addr_metadata: Record<string, unknown> | null
  item_count: string | number
  shipment_id: string | null
  shipment_provider_mode: ProviderMode | null
  biteship_order_id: string | null
  waybill_id: string | null
  shipment_courier_code: string | null
  shipment_courier_service_code: string | null
  shipment_courier_name: string | null
  shipment_service_name: string | null
  shipment_shipping_fee: string | number | null
  shipment_insurance_fee: string | number | null
  shipment_status: string | null
  shipment_area_id: string | null
  shipment_destination_snapshot: BiteshipShipmentDestinationSnapshot | null
  shipment_tracking_history: BiteshipTrackingEvent[] | null
  shipment_delivered_at: Date | string | null
  shipment_created_at: Date | string | null
  shipment_updated_at: Date | string | null
  label_printed_at: Date | string | null
  label_print_count: number | null
}

function toIso(val: Date | string | null | undefined): string {
  if (!val) return new Date().toISOString()
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString()
}

export function mapJoinedToAdminItem(row: AdminShippingJoinedRow): AdminShippingItem {
  const meta = row.order_metadata ?? {}
  const addrMeta = row.addr_metadata ?? {}
  const fallbackName = [row.addr_first_name, row.addr_last_name].filter(Boolean).join(" ").trim()
  const destination: BiteshipShipmentDestinationSnapshot = row.shipment_destination_snapshot ?? {
    recipientName: fallbackName || (typeof meta.customer_name === "string" ? meta.customer_name : "Pelanggan"),
    recipientPhone: row.addr_phone || (typeof meta.customer_phone === "string" ? meta.customer_phone : ""),
    streetAddress: row.addr_address_1 || (typeof meta.street_address === "string" ? meta.street_address : ""),
    city: row.addr_city || (typeof meta.city === "string" ? meta.city : ""),
    district:
      typeof addrMeta.district === "string"
        ? addrMeta.district
        : typeof meta.district === "string"
          ? meta.district
          : "",
    province: row.addr_province || (typeof meta.province === "string" ? meta.province : ""),
    postalCode: row.addr_postal_code || (typeof meta.postal_code === "string" ? meta.postal_code : ""),
    pinpointNote: row.addr_address_2 || (typeof meta.pinpoint_note === "string" ? meta.pinpoint_note : null),
  }

  return {
    id: row.shipment_id ?? row.order_id,
    shipment_id: row.shipment_id,
    order_id: row.order_id,
    display_id: row.display_id,
    provider_mode: row.shipment_provider_mode ?? getShippingMode(),
    biteship_order_id: row.biteship_order_id,
    waybill_id: row.waybill_id,
    courier_code: row.shipment_courier_code ?? (typeof meta.courier_code === "string" ? meta.courier_code : "jne"),
    courier_service_code:
      row.shipment_courier_service_code ??
      (typeof meta.courier_service_code === "string" ? meta.courier_service_code : "reg"),
    courier_name: row.shipment_courier_name ?? (typeof meta.courier_name === "string" ? meta.courier_name : "JNE"),
    service_name: row.shipment_service_name ?? (typeof meta.service_name === "string" ? meta.service_name : "Reguler"),
    shipping_fee: Math.round(Number(row.shipment_shipping_fee ?? meta.shipping_fee ?? 0)),
    insurance_fee: Math.round(Number(row.shipment_insurance_fee ?? meta.insurance_fee ?? 0)),
    status: row.shipment_status ?? "awaiting_shipment",
    payment_status: row.payment_status,
    area_id: row.shipment_area_id ?? (typeof meta.area_id === "string" ? meta.area_id : "area_jkt_cakung"),
    destination_snapshot: destination,
    tracking_history: Array.isArray(row.shipment_tracking_history) ? row.shipment_tracking_history : [],
    delivered_at: row.shipment_delivered_at ? toIso(row.shipment_delivered_at) : null,
    created_at: toIso(row.shipment_created_at ?? row.order_created_at),
    updated_at: toIso(row.shipment_updated_at ?? row.order_updated_at),
    gross_amount: Math.round(Number(meta.gross_amount ?? 0)),
    item_count: Math.max(0, Number(row.item_count ?? 0)),
    label_printed_at: row.label_printed_at ? toIso(row.label_printed_at) : null,
    label_print_count: Math.max(0, Number(row.label_print_count ?? 0)),
  }
}
