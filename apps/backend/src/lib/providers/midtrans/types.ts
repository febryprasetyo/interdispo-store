import type {
  PaymentAttemptStatus,
  PaymentChannel,
  PaymentInstruction,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { MidtransChargeResult, ProviderMode } from "@interdispo/shared-types" with { "resolution-mode": "import" }

export type { MidtransChargeResult }

export interface MidtransChargeCustomer {
  name: string
  email: string
  phone: string
}

export interface MidtransChargeItem {
  id: string
  title: string
  sku: string
  price: number
  quantity: number
}

export interface MidtransChargeInput {
  orderId: string
  displayId: string
  attemptNo: number
  midtransOrderId: string
  channel: PaymentChannel
  grossAmount: number
  expiryMinutes: number
  customer: MidtransChargeCustomer
  items: MidtransChargeItem[]
  cardTokenId?: string
}

export interface MidtransStatusResult {
  transaction_id: string | null
  order_id: string
  transaction_status: PaymentAttemptStatus | string
  payment_type: string
  gross_amount: number
  fraud_status?: string
  raw_response: Record<string, unknown>
}

export interface MidtransCancelResult {
  order_id: string
  transaction_status: string
  raw_response: Record<string, unknown>
}

export interface MidtransWebhookBody {
  order_id: string
  status_code: string
  gross_amount: string | number
  signature_key?: string
  transaction_status: string
  fraud_status?: string
  payment_type?: string
  transaction_id?: string
  settlement_time?: string
  [key: string]: unknown
}

export interface PaymentGatewayProvider {
  readonly mode: ProviderMode
  charge(input: MidtransChargeInput): Promise<MidtransChargeResult>
  getStatus(gatewayOrderId: string): Promise<MidtransStatusResult>
  cancel(gatewayOrderId: string): Promise<MidtransCancelResult>
  verifyWebhookSignature(payload: MidtransWebhookBody): boolean
}

export interface MidtransNotificationResult {
  ok: boolean
  notFound?: boolean
  idempotent?: boolean
  status: string
  orderId?: string
  displayId?: string
  midtransOrderId?: string
  instruction?: PaymentInstruction
}
