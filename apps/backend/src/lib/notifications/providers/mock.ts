import crypto from "node:crypto"
import type {
  WhatsAppProviderAdapter,
  WhatsAppSendInput,
  WhatsAppSendResult,
} from "../types"

export interface MockSentMessageRecord extends WhatsAppSendInput {
  messageId: string
  sentAt: string
}

/**
 * Adapter WhatsApp mode `mock` untuk development & automated test.
 * Menyimpan payload terkirim di memori tanpa panggilan jaringan eksternal.
 */
export class MockWhatsAppAdapter implements WhatsAppProviderAdapter {
  readonly provider = "mock" as const
  private readonly sentMessages: MockSentMessageRecord[] = []

  async sendMessage(input: WhatsAppSendInput): Promise<WhatsAppSendResult> {
    const messageId = `mock_${crypto.randomUUID()}`
    const sentAt = new Date().toISOString()

    this.sentMessages.push({
      ...input,
      messageId,
      sentAt,
    })

    if (process.env.NODE_ENV !== "test") {
      console.info(
        `[WA:mock] Sent confirmation to=${input.toPhone} displayId=${input.templateParams.displayId} messageId=${messageId}`
      )
    }

    return {
      provider: this.provider,
      messageId,
      rawResponse: {
        mode: "mock",
        toPhone: input.toPhone,
        displayId: input.templateParams.displayId,
        sentAt,
      },
    }
  }

  getSentMessages(): readonly MockSentMessageRecord[] {
    return this.sentMessages
  }

  clearSentMessages(): void {
    this.sentMessages.length = 0
  }
}
