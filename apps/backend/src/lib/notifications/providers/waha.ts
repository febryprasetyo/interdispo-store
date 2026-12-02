import { normalizeIndonesianPhone } from "../phone-normalizer"
import {
  WhatsAppSendError,
  type WhatsAppProviderAdapter,
  type WhatsAppSendInput,
  type WhatsAppSendResult,
} from "../types"

export interface WahaAdapterConfig {
  baseUrl?: string
  apiKey?: string
  session?: string
  jitterRangeMs?: [number, number]
  timeoutMs?: number
  fetchFn?: typeof fetch
  sleepFn?: (ms: number) => Promise<void>
}

const DEFAULT_JITTER_RANGE_MS: [number, number] = [1500, 4000]
const DEFAULT_TIMEOUT_MS = 10000

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function computeRandomJitterMs(minMs: number, maxMs: number): number {
  const safeMin = Math.max(0, minMs)
  const safeMax = Math.max(safeMin, maxMs)
  if (safeMax === 0) return 0
  return Math.floor(safeMin + Math.random() * (safeMax - safeMin + 1))
}

/**
 * Adapter WAHA REST API (`/api/sendText`) untuk operasional awal.
 * Menerapkan jitter acak sebelum kirim serta klasifikasi error retryable vs permanen.
 */
export class WahaWhatsAppAdapter implements WhatsAppProviderAdapter {
  readonly provider = "waha" as const
  private readonly baseUrl: string
  private readonly apiKey: string
  private readonly session: string
  private readonly jitterRangeMs: [number, number]
  private readonly timeoutMs: number
  private readonly fetchFn: typeof fetch
  private readonly sleepFn: (ms: number) => Promise<void>

  constructor(config: WahaAdapterConfig = {}) {
    this.baseUrl = (config.baseUrl ?? process.env.WAHA_BASE_URL ?? "").replace(/\/+$/, "")
    this.apiKey = config.apiKey ?? process.env.WAHA_API_KEY ?? ""
    this.session = config.session ?? process.env.WAHA_SESSION ?? "default"
    this.jitterRangeMs = config.jitterRangeMs ?? DEFAULT_JITTER_RANGE_MS
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS
    this.fetchFn = config.fetchFn ?? global.fetch
    this.sleepFn = config.sleepFn ?? defaultSleep
  }

  async sendMessage(input: WhatsAppSendInput): Promise<WhatsAppSendResult> {
    if (!this.baseUrl) {
      throw new WhatsAppSendError("WAHA_BASE_URL belum dikonfigurasi", {
        retryable: false,
        errorCode: "WAHA_CONFIG_MISSING",
      })
    }

    const normalizedPhone = normalizeIndonesianPhone(input.toPhone)
    const chatId = `${normalizedPhone}@c.us`
    const jitterMs = computeRandomJitterMs(this.jitterRangeMs[0], this.jitterRangeMs[1])
    if (jitterMs > 0) {
      await this.sleepFn(jitterMs)
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    }
    if (this.apiKey) {
      headers["X-Api-Key"] = this.apiKey
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)

    let response: Response
    try {
      response = await this.fetchFn(`${this.baseUrl}/api/sendText`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          session: this.session,
          chatId,
          text: input.textBody,
        }),
        signal: controller.signal,
      })
    } catch (err) {
      throw new WhatsAppSendError("Gagal menghubungi WAHA API", {
        retryable: true,
        errorCode: "WAHA_NETWORK_ERROR",
        cause: err,
      })
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) {
      const errorText = await response.text().catch(() => "")
      const retryable = response.status === 429 || response.status >= 500
      throw new WhatsAppSendError(
        `WAHA API gagal dengan status ${response.status}${errorText ? `: ${errorText}` : ""}`,
        {
          retryable,
          statusCode: response.status,
          errorCode: `WAHA_HTTP_${response.status}`,
        }
      )
    }

    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>
    const messageId =
      (typeof data.id === "string" && data.id) ||
      (typeof data.messageId === "string" && data.messageId) ||
      `waha_${Date.now()}`

    return {
      provider: this.provider,
      messageId,
      rawResponse: data,
    }
  }
}
