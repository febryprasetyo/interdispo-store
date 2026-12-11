/**
 * Shared provider contracts (Biteship Shipping & Midtrans Payment Gateway)
 * plus unified guest-order & payment-attempt records across backend & storefront.
 */

import type {
  PaymentAttemptStatus,
  PaymentChannel,
  PaymentInstruction,
} from "./index.js"
import type { PaymentChannelConfig } from "./unification.js"

export type ProviderMode = "mock" | "live"

export interface BiteshipAreaOption {
  id: string
  label: string
  city: string
  district: string
  province?: string
  /** Kelurahan/desa (direktori wilayah lokal). */
  village?: string
  postalCode: string
  zoneMultiplier?: number
  instantAvailable: boolean
  latitude?: number
  longitude?: number
}

export interface BiteshipRateOption {
  courier_code: string            // "jne" | "pos" | "sicepat" | "jnt" | "gojek" | "grab"
  courier_service_code: string    // "reg" | "yes" | "instant"
  courier_name: string
  service_name: string
  price: number
  insurance_fee: number
  duration_text: string           // e.g. "2 - 3 hari" / "2 jam"
  is_instant: boolean
  service_type?: string           // e.g. "instant" | "same_day" | "overnight" | "standard"
  description?: string
  free_shipping_eligible?: boolean
}

export interface BiteshipTrackingEvent {
  status: string
  note: string
  updated_at: string
  location?: string
}

export interface BiteshipShipmentDestinationSnapshot {
  recipientName: string
  recipientPhone: string
  streetAddress: string
  city: string
  district?: string
  province?: string
  postalCode: string
  pinpointNote?: string | null
}

export interface BiteshipShipmentRecord {
  id: string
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
  area_id: string
  destination_snapshot: BiteshipShipmentDestinationSnapshot
  tracking_history: BiteshipTrackingEvent[]
  delivered_at: string | null
  created_at: string
  updated_at: string
}

export interface MidtransChargeResult {
  transaction_id: string
  order_id: string                // Midtrans order id: "${display_id}-${attempt_no}"
  payment_type: string
  transaction_status: PaymentAttemptStatus | string
  gross_amount: number
  channel: PaymentChannel
  expires_at: string
  instruction: PaymentInstruction
  raw_response: Record<string, unknown>
}

export interface PaymentAttemptRecord {
  id: string
  order_id: string
  display_id: string
  attempt_no: number
  midtrans_order_id: string
  channel: PaymentChannel
  provider_mode: ProviderMode
  transaction_id: string | null
  payment_type: string
  transaction_status: PaymentAttemptStatus
  gross_amount: number
  instructions: PaymentInstruction
  raw_response: Record<string, unknown> | null
  expires_at: string
  settled_at: string | null
  created_at: string
  updated_at: string
}

export interface GuestOrderItemSummary {
  id?: string
  title: string
  variant_title?: string | null
  sku: string
  quantity: number
  unit_price: number
  subtotal: number
  thumbnail?: string | null
}

export interface GuestOrderPayload {
  order_id: string
  display_id: string
  status: PaymentAttemptStatus
  payment_status: string
  payment_mode: ProviderMode
  shipping_mode: ProviderMode
  subtotal: number
  discount_amount: number
  /** Poin Dispo discount (Rupiah), separate from the promo discount. */
  points_discount_amount?: number
  shipping_fee: number
  insurance_fee: number
  gross_amount: number
  expires_at: string
  created_at: string
  customer_name: string
  customer_email: string
  customer_phone: string
  shipping_summary: string
  courier_name?: string
  service_name?: string
  items: GuestOrderItemSummary[]
  active_attempt: PaymentAttemptRecord | null
  active_instruction: PaymentInstruction | null
  enabled_channels: PaymentChannelConfig[]
}
