import type {
  BiteshipAreaOption,
  BiteshipRateOption,
  BiteshipShipmentDestinationSnapshot,
  BiteshipShipmentRecord,
  BiteshipTrackingEvent,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { BiteshipSimulatedError } from "./errors"

export type BiteshipShipmentStatus =
  | "confirmed"
  | "allocated"
  | "picking_up"
  | "picked"
  | "dropping_off"
  | "delivered"
  | "returned"
  | "cancelled"

export interface WarehouseOriginConfig {
  contactName: string
  contactPhone: string
  address: string
  postalCode: string
  areaId?: string
  latitude?: number
  longitude?: number
  note?: string
}

export interface GetRatesInput {
  areaId: string
  destinationPostalCode?: string
  destinationLatitude?: number
  destinationLongitude?: number
  weightGrams: number
  subtotal?: number
  activeCourierCodes?: string[]
  freeShippingThreshold?: number
  shippingInsuranceFee?: number
}

export interface GetRatesResult {
  rates: BiteshipRateOption[]
  freeShippingThreshold: number
  shippingInsuranceFee: number
}

export interface CreateShipmentItemInput {
  name: string
  description?: string
  sku?: string
  value: number
  quantity: number
  weightGrams: number
}

export interface CreateShipmentInput {
  orderId: string
  displayId: string
  courierCode: string
  courierServiceCode: string
  courierName: string
  serviceName: string
  shippingFee: number
  insuranceFee: number
  areaId: string
  destination: BiteshipShipmentDestinationSnapshot
  destinationLatitude?: number
  destinationLongitude?: number
  items: CreateShipmentItemInput[]
  origin?: WarehouseOriginConfig
  orderNote?: string
  /** Mock-only error simulation trigger (ignored in live mode). */
  simulateError?: BiteshipSimulatedError
}

export interface CreateShipmentResult {
  shipment: BiteshipShipmentRecord
  biteshipOrderId: string
  waybillId: string
  rawResponse?: Record<string, unknown>
}

export interface CancelShipmentResult {
  biteshipOrderId: string
  status: string
  cancelled: boolean
}

export interface BiteshipWebhookBody {
  event?: string
  order_id?: string
  courier_waybill_id?: string
  waybill_id?: string
  status: string
  note?: string
  location?: string
  updated_at?: string
  [key: string]: unknown
}

export interface BiteshipWebhookResult {
  ok: boolean
  notFound?: boolean
  idempotent?: boolean
  status: string
  shipment?: BiteshipShipmentRecord
}

export interface ShippingProvider {
  readonly mode: ProviderMode
  searchAreas(query: string): Promise<BiteshipAreaOption[]>
  getRates(input: GetRatesInput): Promise<GetRatesResult>
  createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult>
  getTracking(shipmentOrBiteshipId: string): Promise<BiteshipTrackingEvent[]>
  cancelShipment(biteshipOrderId: string): Promise<CancelShipmentResult>
}
