/**
 * Shared TypeScript contracts between apps/backend (Medusa.js v2)
 * and apps/storefront (Next.js 15 App Router).
 *
 * Source of truth:
 * - docs/superpowers/specs/2026-11-26-interdispo-ecommerce-design.md (SDD v1.1.0)
 * - docs/superpowers/plans/2026-11-26-interdispo-ecommerce.md
 * - docs/superpowers/specs/2026-12-01-storefront-unification-sdd.md
 */

export interface MedicalProductMetadata {
  nie_akd_akl: string | null      // e.g. "AKD 20902310412"
  kemasan_unit: string            // e.g. "Box isi 100 pcs"
  brand: string                   // "INTERDISPO"
  sterilitas?: string             // e.g. "EO Steril" | "Non-Steril"
  requires_unboxing_video: boolean
}

export type PaymentChannel =
  | "qris"
  | "va_bca"
  | "va_mandiri"
  | "va_bni"
  | "va_bri"
  | "va_permata"
  | "va_cimb"
  | "va_bsi"
  | "va_danamon"
  | "va_seabank"
  | "va_saqu"
  | "va_other"
  | "gopay"
  | "shopeepay"
  | "cc"

export type PaymentAttemptStatus =
  | "awaiting_method"
  | "pending"
  | "settlement"
  | "expire"
  | "cancel"
  | "deny"
  | "refunded"

export interface PaymentInstruction {
  channel: PaymentChannel
  va_number?: string
  biller_code?: string            // Mandiri Bill
  bill_key?: string               // Mandiri Bill
  qr_code_url?: string            // QRIS / GoPay QR
  qr_string?: string
  deeplink_url?: string           // GoPay / ShopeePay app deeplink
  redirect_url?: string           // Optional 3DS CC redirect
  expires_at: string              // ISO-8601
}

export interface CheckoutCompleteRequest {
  cart_id: string
  shipping_insurance: boolean
  accepted_terms: true
}

export interface CheckoutCompleteResponse {
  order_id: string
  display_id: string              // e.g. "IDP-20261126-8842"
  status: "awaiting_method" | "pending"
  gross_amount: number
  expires_at: string              // ISO-8601
  payment_page_url: string        // "/checkout/payment/[display_id]"
}

export interface PaymentChargeRequest {
  channel: PaymentChannel
  card_token_id?: string          // Only for optional CC via MidtransNew3ds
}

export interface PaymentChargeResponse {
  order_id: string
  display_id: string
  midtrans_order_id: string       // Deterministic: "IDP-20261126-8842-A1"
  attempt_no: number
  status: PaymentAttemptStatus
  gross_amount: number
  instruction: PaymentInstruction
}

export interface GuestPendingOrderSummary {
  order_id: string
  display_id: string
  status: PaymentAttemptStatus
  gross_amount: number
  expires_at: string
  midtrans_order_id: string | null
  active_instruction: PaymentInstruction | null
  shipping_summary: string
}

export interface InsufficientStockItem {
  variant_id: string
  requested: number
  available: number
}

export interface OrderPaymentLinkPayload {
  order_id: string
  display_id: string
  customer_name: string
  customer_email: string
  customer_phone: string
  gross_amount: number
  expires_at: string
  payment_page_url: string
}

export interface OrderPaidPayload {
  order_id: string
  display_id: string
  customer_name: string
  customer_email: string
  customer_phone: string
  gross_amount: number
  paid_at: string
}

export interface OrderShippedPayload {
  order_id: string
  display_id: string
  customer_name: string
  customer_email: string
  customer_phone: string
  courier_name: string
  waybill_id: string
  tracking_url?: string
}

export interface DeliveryResult {
  success: boolean
  provider: string
  message_id?: string
  error?: string
}

export interface WhatsAppProvider {
  sendOrderCreated(params: OrderPaymentLinkPayload): Promise<DeliveryResult>
  sendPaymentPaid(params: OrderPaidPayload): Promise<DeliveryResult>
  sendWaybillIssued(params: OrderShippedPayload): Promise<DeliveryResult>
}

export * from "./rbac.js"
export * from "./cms.js"
export * from "./catalog.js"
export * from "./providers.js"
export * from "./unification.js"
export * from "./notifications.js"
export * from "./customers.js"
export * from "./loyalty.js"
export * from "./saved-cart.js"
