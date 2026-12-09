import type {
  AdminOrderPoints,
  BiteshipShipmentDestinationSnapshot,
  BiteshipShipmentRecord,
  BiteshipTrackingEvent,
  GuestOrderItemSummary,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export class CheckoutError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message)
    this.name = "CheckoutError"
  }
}

export interface CheckoutItemInput {
  variantId?: string
  sku?: string
  quantity: number
}

export interface CheckoutCustomerInput {
  name: string
  phone: string
  email: string
}

export interface CheckoutShippingInput {
  areaId: string
  streetAddress: string
  postalCode: string
  destinationLatitude?: number
  destinationLongitude?: number
  pinpointNote?: string
  courierCode: string
  courierServiceCode: string
  insuranceEnabled: boolean
}

export interface CheckoutCompleteInput {
  items: CheckoutItemInput[]
  customer: CheckoutCustomerInput
  shipping: CheckoutShippingInput
  promoCode?: string
  pointsToRedeem?: number
  acceptedTerms: boolean
  idempotencyKey: string
  customerId?: string | null
  clientIp?: string | null
}

export interface CheckoutCompleteResult {
  displayId: string
  orderId: string
  guestToken: string
  grossAmount: number
  subtotal: number
  discountAmount: number
  pointsRedeemed?: number
  pointsDiscountAmount?: number
  shippingFee: number
  insuranceFee: number
  expiresAt: string
  paymentMode: ProviderMode
  shippingMode: ProviderMode
  idempotent: boolean
}

export interface TrackOrderInput {
  displayId: string
  contact?: string
  guestToken?: string
}

export interface TrackOrderResult {
  orderId: string
  displayId: string
  status: string
  paymentStatus: string
  shippingStatus: string
  paymentMode: ProviderMode
  shippingMode: ProviderMode
  createdAt: string
  customerName: string
  shippingSummary: string
  subtotal: number
  discountAmount: number
  pointsDiscountAmount?: number
  shippingFee: number
  insuranceFee: number
  grossAmount: number
  courierCode: string
  courierName: string
  serviceName: string
  waybillId: string | null
  deliveredAt: string | null
  returnEligible: boolean
  returnClaimWindowHours: number
  items: GuestOrderItemSummary[]
  shipment: BiteshipShipmentRecord | null
  tracking_history: BiteshipTrackingEvent[]
}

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

export interface AdminInterdispoOrderItem {
  order_id: string
  display_id: string
  order_status: string
  payment_status: string
  payment_channel: string | null
  midtrans_order_id: string | null
  shipping_status: string
  courier_name: string | null
  service_name: string | null
  waybill_id: string | null
  label_printed_at: string | null
  label_print_count: number
  gross_amount: number
  customer_name: string
  customer_email: string | null
  customer_phone: string | null
  item_count: number
  created_at: string
  expires_at: string | null
  settled_at: string | null
}

export interface AdminInterdispoOrderCounts {
  all: number
  paid: number
  pending: number
  awaiting_shipment: number
  shipped: number
}

export interface AdminInterdispoOrderListResponse {
  orders: AdminInterdispoOrderItem[]
  counts: AdminInterdispoOrderCounts
}

export interface AdminInterdispoOrderDetail extends AdminInterdispoOrderItem {
  payment_mode: ProviderMode | null
  shipping_mode: ProviderMode | null
  biteship_order_id: string | null
  courier_code: string | null
  courier_service_code: string | null
  subtotal: number
  discount_amount: number
  shipping_fee: number
  insurance_fee: number
  delivered_at: string | null
  transaction_id: string | null
  destination_snapshot: BiteshipShipmentDestinationSnapshot | null
  tracking_history: BiteshipTrackingEvent[]
  /** Poin Dispo earned and used on this order (detail endpoint only). */
  points?: AdminOrderPoints
}
