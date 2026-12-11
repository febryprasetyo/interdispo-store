import { ResendEmailProvider, resolveEmailSender } from "../../src/lib/notifications/providers/resend"
import { EmailSendError } from "../../src/lib/notifications/email-types"
import {
  buildPaymentPaidEmail,
  buildShipmentDispatchedEmail,
} from "../../src/lib/notifications/email-templates"

/** Akronim lama kategori produk; ditulis sebagai pola agar istilahnya tidak muncul di repo. */
const LEGACY_TERM_PATTERN = /b[m]hp/i

describe("Resend Email Provider & HTML Templates", () => {
  const originalEnv = process.env
  const originalFetch = global.fetch

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      RESEND_API_KEY: "re_test_123456",
      EMAIL_FROM: "Interdispo <no-reply@interdispo.id>",
      STOREFRONT_PUBLIC_URL: "https://interdispo.id",
    }
  })

  afterEach(() => {
    process.env = originalEnv
    global.fetch = originalFetch
    jest.restoreAllMocks()
  })

  describe("ResendEmailProvider (strict mode)", () => {
    it("throws non-retryable EmailSendError when RESEND_API_KEY is missing", async () => {
      delete process.env.RESEND_API_KEY
      const provider = new ResendEmailProvider()

      await expect(
        provider.sendEmail({
          toEmail: "buyer@example.com",
          subject: "Test",
          html: "<p>Test</p>",
          text: "Test",
        })
      ).rejects.toMatchObject({
        name: "EmailSendError",
        retryable: false,
        errorCode: "RESEND_NOT_CONFIGURED",
      })
    })

    it("throws non-retryable EmailSendError when EMAIL_FROM is missing", async () => {
      delete process.env.EMAIL_FROM
      const provider = new ResendEmailProvider()

      await expect(
        provider.sendEmail({
          toEmail: "buyer@example.com",
          subject: "Test",
          html: "<p>Test</p>",
          text: "Test",
        })
      ).rejects.toMatchObject({
        name: "EmailSendError",
        retryable: false,
        errorCode: "RESEND_NOT_CONFIGURED",
      })
    })

    it("resolves the sender per category with EMAIL_FROM as fallback", () => {
      const env = {
        EMAIL_FROM: "fallback@interdispo.co.id",
        EMAIL_FROM_ORDERS: "Interdispo <orders@interdispo.co.id>",
        EMAIL_FROM_NOREPLY: " Interdispo <noreply@interdispo.co.id> ",
      }
      expect(resolveEmailSender("transaction", env)).toBe("Interdispo <orders@interdispo.co.id>")
      expect(resolveEmailSender("account", env)).toBe("Interdispo <noreply@interdispo.co.id>")
      expect(resolveEmailSender(undefined, env)).toBe("Interdispo <noreply@interdispo.co.id>")
      expect(resolveEmailSender("transaction", { EMAIL_FROM: "fallback@interdispo.co.id" })).toBe(
        "fallback@interdispo.co.id"
      )
      expect(resolveEmailSender("account", { EMAIL_FROM_NOREPLY: "  " })).toBeNull()
    })

    it("sends transaction mail from EMAIL_FROM_ORDERS and account mail from EMAIL_FROM_NOREPLY", async () => {
      process.env.EMAIL_FROM_ORDERS = "Interdispo <orders@interdispo.co.id>"
      process.env.EMAIL_FROM_NOREPLY = "Interdispo <noreply@interdispo.co.id>"
      const fetchMock = jest.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ id: "re_msg_1" }),
      }))
      global.fetch = fetchMock as unknown as typeof fetch
      const provider = new ResendEmailProvider()
      const base = { toEmail: "buyer@example.com", subject: "S", html: "<p>H</p>", text: "H" }

      await provider.sendEmail({ ...base, sender: "transaction" })
      await provider.sendEmail(base)
      const froms = fetchMock.mock.calls.map(
        (call) => JSON.parse(String((call as unknown as [string, RequestInit])[1].body)).from
      )
      expect(froms).toEqual([
        "Interdispo <orders@interdispo.co.id>",
        "Interdispo <noreply@interdispo.co.id>",
      ])
    })

    it("names the missing sender variable for transaction mail", async () => {
      delete process.env.EMAIL_FROM
      delete process.env.EMAIL_FROM_ORDERS
      await expect(
        new ResendEmailProvider().sendEmail({
          sender: "transaction",
          toEmail: "buyer@example.com",
          subject: "S",
          html: "<p>H</p>",
          text: "H",
        })
      ).rejects.toThrow(/EMAIL_FROM_ORDERS/)
    })

    it("sends email via Resend REST API and returns messageId", async () => {
      const fetchMock = jest.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ id: "re_msg_999" }),
      })) as unknown as typeof fetch
      global.fetch = fetchMock

      const provider = new ResendEmailProvider()
      const res = await provider.sendEmail({
        toEmail: "buyer@example.com",
        subject: "Konfirmasi Pembayaran",
        html: "<p>Halo</p>",
        text: "Halo",
      })

      expect(res).toEqual({
        provider: "resend",
        messageId: "re_msg_999",
        rawResponse: { id: "re_msg_999" },
      })
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.resend.com/emails",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: "Bearer re_test_123456",
            "Content-Type": "application/json",
          }),
        })
      )
    })

    it("marks 429 and 5xx responses as retryable, and 4xx as non-retryable", async () => {
      global.fetch = jest.fn(async () => ({
        ok: false,
        status: 429,
        text: async () => JSON.stringify({ message: "Rate limit exceeded" }),
      })) as unknown as typeof fetch

      const provider = new ResendEmailProvider()
      await expect(
        provider.sendEmail({
          toEmail: "buyer@example.com",
          subject: "Test",
          html: "<p>Test</p>",
          text: "Test",
        })
      ).rejects.toMatchObject({
        name: "EmailSendError",
        retryable: true,
        statusCode: 429,
      })

      global.fetch = jest.fn(async () => ({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ message: "Invalid API key" }),
      })) as unknown as typeof fetch

      await expect(
        provider.sendEmail({
          toEmail: "buyer@example.com",
          subject: "Test",
          html: "<p>Test</p>",
          text: "Test",
        })
      ).rejects.toBeInstanceOf(EmailSendError)

      await expect(
        provider.sendEmail({
          toEmail: "buyer@example.com",
          subject: "Test",
          html: "<p>Test</p>",
          text: "Test",
        })
      ).rejects.toMatchObject({
        retryable: false,
        statusCode: 401,
      })
    })
  })

  describe("Email HTML Templates", () => {
    it("builds responsive payment_paid email with magic link and zero forbidden terms", () => {
      const composed = buildPaymentPaidEmail({
        buyerName: "Dr. Budi <Klinik>",
        displayId: "IDP-20261203-0001",
        items: [{ title: "Alkohol Swab Box", quantity: 2 }],
        grossAmount: 150000,
        trackingToken: "tok_abc123",
      })

      expect(composed.subject).toContain("IDP-20261203-0001")
      expect(composed.html).toContain("cid:interdispo-logo")
      expect(composed.attachments?.[0]?.contentId).toBe("interdispo-logo")
      expect(composed.html).not.toContain("Perlengkapan Medis &amp; Alat Kesehatan Terpercaya")
      expect(composed.html).toContain("Dr. Budi &lt;Klinik&gt;")
      expect(composed.html).toContain("Rp 150.000")
      expect(composed.html).toContain(
        "https://interdispo.co.id/lacak-pesanan?order=IDP-20261203-0001&amp;token=tok_abc123"
      )
      expect(composed.text).toContain("https://interdispo.co.id/lacak-pesanan?order=IDP-20261203-0001&token=tok_abc123")
      expect(composed.html).not.toMatch(LEGACY_TERM_PATTERN)
      expect(composed.text).not.toMatch(LEGACY_TERM_PATTERN)
      expect(composed.subject).not.toMatch(LEGACY_TERM_PATTERN)
    })

    it("builds responsive shipment_dispatched email with waybill, courier, and magic link", () => {
      const composed = buildShipmentDispatchedEmail({
        buyerName: "Siti Aminah",
        displayId: "IDP-20261203-0002",
        items: [{ title: "Masker Medis 3-Ply", quantity: 5 }],
        courierName: "JNE",
        courierServiceName: "REG",
        waybillId: "JNE1234567890",
        trackingToken: "tok_ship456",
      })

      expect(composed.subject).toContain("IDP-20261203-0002")
      expect(composed.html).toContain("JNE1234567890")
      expect(composed.html).toContain("JNE")
      expect(composed.html).toContain("REG")
      expect(composed.html).toContain(
        "https://interdispo.co.id/lacak-pesanan?order=IDP-20261203-0002&amp;token=tok_ship456"
      )
      expect(composed.text).toContain("JNE1234567890")
      expect(composed.text).toContain("https://interdispo.co.id/lacak-pesanan?order=IDP-20261203-0002&token=tok_ship456")
      expect(composed.html).not.toMatch(LEGACY_TERM_PATTERN)
      expect(composed.text).not.toMatch(LEGACY_TERM_PATTERN)
    })
  })
})
