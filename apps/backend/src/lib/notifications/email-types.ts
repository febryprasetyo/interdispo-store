import type { OrderConfirmationItem } from "./types"

export type EmailProviderName = "resend"

export interface EmailAttachment {
  filename: string
  content: string
  contentId?: string
}

/**
 * Kategori alamat pengirim: `transaction` (pesanan & pembayaran, EMAIL_FROM_ORDERS) atau
 * `account` (akun Store & Admin/CMS, sistem; EMAIL_FROM_NOREPLY). Default `account`.
 */
export type EmailSenderCategory = "transaction" | "account"

export interface EmailSendInput {
  sender?: EmailSenderCategory
  toEmail: string
  subject: string
  html: string
  text: string
  replyTo?: string
  attachments?: EmailAttachment[]
}

export interface EmailSendResult {
  provider: EmailProviderName
  messageId: string
  rawResponse?: Record<string, unknown>
}

export interface EmailProviderAdapter {
  readonly provider: EmailProviderName
  sendEmail(input: EmailSendInput): Promise<EmailSendResult>
}

export interface EmailSendErrorOptions {
  retryable: boolean
  statusCode?: number
  errorCode?: string
  cause?: unknown
}

/** Error pengiriman email yang membedakan kegagalan sementara (retryable) dan permanen. */
export class EmailSendError extends Error {
  readonly retryable: boolean
  readonly statusCode?: number
  readonly errorCode?: string
  readonly cause?: unknown

  constructor(message: string, options: EmailSendErrorOptions) {
    super(message)
    this.name = "EmailSendError"
    this.retryable = options.retryable
    this.statusCode = options.statusCode
    this.errorCode = options.errorCode
    if (options.cause !== undefined) {
      this.cause = options.cause
    }
  }
}

export interface PaymentPaidEmailContext {
  buyerName?: string | null
  displayId: string
  items: OrderConfirmationItem[]
  grossAmount: number
  trackingToken: string
  storefrontPublicUrl?: string
}

export interface ShipmentDispatchedEmailContext {
  buyerName?: string | null
  displayId: string
  items: OrderConfirmationItem[]
  courierName: string
  courierServiceName?: string | null
  waybillId: string
  trackingToken: string
  storefrontPublicUrl?: string
}

export interface ComposedEmailMessage {
  subject: string
  html: string
  text: string
  magicLinkUrl: string
  manualTrackingUrl: string
  attachments?: EmailAttachment[]
}
