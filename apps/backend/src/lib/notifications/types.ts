export type WhatsAppProviderName = "mock" | "waha" | "meta"

export interface OrderConfirmationItem {
  title: string
  quantity: number
}

export interface OrderConfirmationContext {
  buyerName?: string | null
  displayId: string
  items: OrderConfirmationItem[]
  grossAmount: number
  paymentStatusLabel?: string
  trackingToken: string
  storefrontPublicUrl?: string
}

export interface WhatsAppTemplateParams {
  buyerName: string
  displayId: string
  itemSummary: string
  grossAmountFormatted: string
  paymentStatusLabel: string
  magicLinkUrl: string
  manualTrackingUrl: string
}

export interface ComposedWhatsAppMessage {
  textBody: string
  templateParams: WhatsAppTemplateParams
}

export interface WhatsAppSendInput {
  toPhone: string
  textBody: string
  templateParams: WhatsAppTemplateParams
}

export interface WhatsAppSendResult {
  provider: WhatsAppProviderName
  messageId: string
  rawResponse?: Record<string, unknown>
}

export interface WhatsAppProviderAdapter {
  readonly provider: WhatsAppProviderName
  sendMessage(input: WhatsAppSendInput): Promise<WhatsAppSendResult>
}

export interface WhatsAppSendErrorOptions {
  retryable: boolean
  statusCode?: number
  errorCode?: string
  cause?: unknown
}

/** Error pengiriman WhatsApp yang membedakan kegagalan sementara (retryable) dan permanen. */
export class WhatsAppSendError extends Error {
  readonly retryable: boolean
  readonly statusCode?: number
  readonly errorCode?: string
  readonly cause?: unknown

  constructor(message: string, options: WhatsAppSendErrorOptions) {
    super(message)
    this.name = "WhatsAppSendError"
    this.retryable = options.retryable
    this.statusCode = options.statusCode
    this.errorCode = options.errorCode
    if (options.cause !== undefined) {
      this.cause = options.cause
    }
  }
}

/** Error validasi ketika nomor telepon penerima tidak dapat dinormalisasi ke format E.164 Indonesia. */
export class PhoneNormalizationError extends Error {
  readonly code = "INVALID_PHONE"

  constructor(message: string) {
    super(message)
    this.name = "PhoneNormalizationError"
  }
}
