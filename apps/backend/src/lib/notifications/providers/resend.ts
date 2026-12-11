import {
  EmailSendError,
  type EmailProviderAdapter,
  type EmailSenderCategory,
  type EmailSendInput,
  type EmailSendResult,
} from "../email-types"

const RESEND_API_URL = "https://api.resend.com/emails"
const REQUEST_TIMEOUT_MS = 10000

/**
 * Alamat pengirim per kategori: transaksi -> EMAIL_FROM_ORDERS, akun/sistem -> EMAIL_FROM_NOREPLY.
 * EMAIL_FROM tetap dipakai sebagai cadangan agar konfigurasi lama tetap berjalan.
 */
export function resolveEmailSender(
  category: EmailSenderCategory = "account",
  env: NodeJS.ProcessEnv = process.env
): string | null {
  const specific = category === "transaction" ? env.EMAIL_FROM_ORDERS : env.EMAIL_FROM_NOREPLY
  return specific?.trim() || env.EMAIL_FROM?.trim() || null
}

/**
 * Adapter pengiriman email transaksi menggunakan Resend REST API (strict mode).
 * Gagal permanen (non-retryable) apabila RESEND_API_KEY atau alamat pengirim belum dikonfigurasi.
 */
export class ResendEmailProvider implements EmailProviderAdapter {
  readonly provider = "resend" as const

  async sendEmail(input: EmailSendInput): Promise<EmailSendResult> {
    const apiKey = process.env.RESEND_API_KEY?.trim()
    const fromEmail = resolveEmailSender(input.sender)

    if (!apiKey || !fromEmail) {
      throw new EmailSendError(
        input.sender === "transaction"
          ? "Konfigurasi Resend belum lengkap: RESEND_API_KEY dan EMAIL_FROM_ORDERS wajib diisi."
          : "Konfigurasi Resend belum lengkap: RESEND_API_KEY dan EMAIL_FROM_NOREPLY wajib diisi.",
        {
          retryable: false,
          errorCode: "RESEND_NOT_CONFIGURED",
        }
      )
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    let response: Response
    try {
      response = await fetch(RESEND_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [input.toEmail],
          subject: input.subject,
          html: input.html,
          text: input.text,
          ...(input.replyTo ? { reply_to: input.replyTo } : {}),
          ...(input.attachments && input.attachments.length > 0
            ? {
                attachments: input.attachments.map((att) => ({
                  filename: att.filename,
                  content: att.content,
                  ...(att.contentId ? { content_id: att.contentId } : {}),
                })),
              }
            : {}),
        }),
        signal: controller.signal,
      })
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError"
      throw new EmailSendError(
        isAbort
          ? "Timeout saat menghubungi Resend API."
          : `Gagal menghubungi Resend API: ${err instanceof Error ? err.message : String(err)}`,
        {
          retryable: true,
          errorCode: isAbort ? "RESEND_TIMEOUT" : "RESEND_NETWORK_ERROR",
          cause: err,
        }
      )
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) {
      const rawText = await response.text().catch(() => "")
      let parsedMsg = rawText
      try {
        const json = JSON.parse(rawText) as { message?: string; name?: string }
        parsedMsg = json.message || json.name || rawText
      } catch {
        // Keep rawText
      }

      const retryable = response.status === 429 || response.status >= 500
      throw new EmailSendError(
        `Resend API mengembalikan HTTP ${response.status}: ${parsedMsg || "Unknown error"}`,
        {
          retryable,
          statusCode: response.status,
          errorCode: `RESEND_HTTP_${response.status}`,
        }
      )
    }

    const data = (await response.json().catch(() => ({}))) as { id?: string }
    if (!data.id) {
      throw new EmailSendError("Resend API tidak mengembalikan message id.", {
        retryable: true,
        errorCode: "RESEND_MISSING_ID",
      })
    }

    return {
      provider: "resend",
      messageId: data.id,
      rawResponse: data as Record<string, unknown>,
    }
  }
}
