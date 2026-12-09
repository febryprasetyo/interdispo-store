import type {
  OrderPointsEarned,
  BiteshipShipmentRecord,
  BiteshipTrackingEvent,
  GuestOrderItemSummary,
  ReturnClaimRecord,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export class AccountError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "AccountError"
    this.status = status
    this.code = code
  }
}

export interface ProfileUpdateInput {
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
  email?: string
  company_name?: string | null
  metadata?: Record<string, unknown>
}

export interface AddressUpsertInput {
  label?: string
  recipient_name?: string
  first_name?: string
  last_name?: string
  phone?: string
  street_address?: string
  address_1?: string
  area_id?: string | null
  areaId?: string | null
  district?: string | null
  city?: string
  province?: string
  postal_code?: string
  pinpoint_note?: string | null
  latitude?: number | null
  longitude?: number | null
  is_default?: boolean
  is_default_shipping?: boolean
}

export interface AccountPaymentAttemptSummary {
  id: string
  channel: string
  payment_type: string
  transaction_status: string
  gross_amount: number
  expires_at: string
  settled_at: string | null
}

export interface AccountOrderSummary {
  /** Poin Dispo earned by this order (net of clawbacks); null when it earns none. */
  pointsEarned?: OrderPointsEarned | null
  /** Poin Dispo discount (Rupiah) applied to this order. */
  pointsDiscountAmount?: number
  orderId: string
  displayId: string
  status: string
  paymentStatus: string
  shippingStatus: string
  createdAt: string
  subtotal: number
  discountAmount: number
  shippingFee: number
  insuranceFee: number
  grossAmount: number
  courierName: string
  serviceName: string
  waybillId: string | null
  deliveredAt: string | null
  returnEligible: boolean
  returnClaimWindowHours: number
  itemCount: number
  items: GuestOrderItemSummary[]
  paymentAttempt: AccountPaymentAttemptSummary | null
  shipment: BiteshipShipmentRecord | null
}

export interface AccountOrderDetail extends AccountOrderSummary {
  customerName: string
  shippingSummary: string
  tracking_history: BiteshipTrackingEvent[]
  returnClaims: ReturnClaimRecord[]
}
