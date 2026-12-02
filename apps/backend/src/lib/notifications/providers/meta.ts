import { normalizeIndonesianPhone } from "../phone-normalizer"
import {
  WhatsAppSendError,
  type WhatsAppProviderAdapter,
  type WhatsAppSendInput,
  type WhatsAppSendResult,
} from "../types"

export interface MetaAdapterConfig {
  phoneNumberId?: string
  accessToken?: string
  templateName?: string
  languageCode?: string
  apiVersion?: string
  timeoutMs?: number
  fetchFn?: typeof fetch
}

const DEFAULT_TEMPLATE_NAME = "order_payment_confirmation"
const DEFAULT_LANGUAGE_CODE = "id"
const DEFAULT_API_VERSION = "v21.0"
const DEFAULT_TIMEOUT_MS = 10000
const NON_RETRYABLE_META_ERROR_CODES = new Set([131026, 132000, 132001, 132012, 100])

/**
 * Adapter Meta WhatsApp Cloud Graph API untuk pengiriman Utility Template.
 */
export class MetaWhatsAppAdapter implements WhatsAppProviderAdapter {
  readonly provider = "meta" as const
  private readonly phoneNumberId: string
  private readonly accessToken: string
  private readonly templateName: string
  private readonly languageCode: string
  private readonly apiVersion: string
  private readonly timeoutMs: number
  private readonly fetchFn: typeof fetch

  constructor(config: MetaAdapterConfig = {}) {
    this.phoneNumberId =
      config.phoneNumberId ??
      process.env.META_WA_PHONE_NUMBER_ID ??
      process.env.META_WA_PHONE_ID ??
      ""
    this.accessToken = config.accessToken ?? process.env.META_WA_ACCESS_TOKEN ?? ""
    this.templateName =
      config.templateName ?? process.env.META_WA_TEMPLATE_NAME ?? DEFAULT_TEMPLATE_NAME
    this.languageCode = config.languageCode ?? DEFAULT_LANGUAGE_CODE
    this.apiVersion = config.apiVersion ?? DEFAULT_API_VERSION
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS
    this.fetchFn = config.fetchFn ?? global.fetch
  }

  async sendMessage(input: WhatsAppSendInput): Promise<WhatsAppSendResult> {
    if (!this.phoneNumberId || !this.accessToken) {
      throw new WhatsAppSendError(
        "META_WA_PHONE_NUMBER_ID atau META_WA_ACCESS_TOKEN belum dikonfigurasi",
        {
          retryable: false,
          errorCode: "META_CONFIG_MISSING",
        }
      )
    }

    const toPhone = normalizeIndonesianPhone(input.toPhone)
    const params = input.templateParams
    const endpoint = `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/messages`

    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: toPhone,
      type: "template",
      template: {
        name: this.templateName,
        language: { code: this.languageCode },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: params.buyerName },
              { type: "text", text: params.displayId },
              { type: "text", text: params.paymentStatusLabel },
              { type: "text", text: params.itemSummary },
              { type: "text", text: params.grossAmountFormatted },
              { type: "text", text: params.magicLinkUrl },
              { type: "text", text: params.manualTrackingUrl },
            ],
          },
        ],
      },
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)

    let response: Response
    try {
      response = await this.fetchFn(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.accessToken}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })
    } catch (err) {
      throw new WhatsAppSendError("Gagal menghubungi Meta WhatsApp Graph API", {
        retryable: true,
        errorCode: "META_NETWORK_ERROR",
        cause: err,
      })
    } finally {
      clearTimeout(timer)
    }

    const data = (await response.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>
      error?: { message?: string; code?: number }
    } & Record<string, unknown>

    if (!response.ok) {
      const metaCode = typeof data.error?.code === "number" ? data.error.code : undefined
      const isPermanentCode =
        metaCode !== undefined && NON_RETRYABLE_META_ERROR_CODES.has(metaCode)
      const retryable = !isPermanentCode && (response.status === 429 || response.status >= 500)
      const detail = data.error?.message || `HTTP ${response.status}`

      throw new WhatsAppSendError(`Meta WhatsApp API gagal: ${detail}`, {
        retryable,
        statusCode: response.status,
        errorCode: metaCode !== undefined ? String(metaCode) : `META_HTTP_${response.status}`,
      })
    }

    const messageId = data.messages?.[0]?.id || `meta_${Date.now()}`
    return {
      provider: this.provider,
      messageId,
      rawResponse: data,
    }
  }
}
