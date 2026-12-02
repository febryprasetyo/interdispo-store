import {
  PhoneNormalizationError,
  WhatsAppSendError,
  buildGuestPaymentConfirmationMessage,
  getWhatsAppProvider,
  normalizeIndonesianPhone,
} from "../../src/lib/notifications"
import { MetaWhatsAppAdapter } from "../../src/lib/notifications/providers/meta"
import { MockWhatsAppAdapter } from "../../src/lib/notifications/providers/mock"
import { WahaWhatsAppAdapter } from "../../src/lib/notifications/providers/waha"

describe("WhatsApp Notification Adapter (Fase 3)", () => {
  const originalEnv = process.env
  const originalFetch = global.fetch

  beforeEach(() => {
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = originalEnv
    global.fetch = originalFetch
    jest.restoreAllMocks()
  })

  describe("normalizeIndonesianPhone", () => {
    it("normalizes 08xx with hyphens to 628xx", () => {
      expect(normalizeIndonesianPhone("0811-2000-4700")).toBe("6281120004700")
    })

    it("normalizes +62 with spaces to 628xx", () => {
      expect(normalizeIndonesianPhone("+62 812 3456 7890")).toBe("6281234567890")
    })

    it("keeps valid 628xx unchanged", () => {
      expect(normalizeIndonesianPhone("6281398765432")).toBe("6281398765432")
    })

    it("normalizes bare 8xx to 628xx", () => {
      expect(normalizeIndonesianPhone("81234567890")).toBe("6281234567890")
    })

    it("throws PhoneNormalizationError on invalid or empty input", () => {
      expect(() => normalizeIndonesianPhone("123")).toThrow(PhoneNormalizationError)
      expect(() => normalizeIndonesianPhone("")).toThrow(PhoneNormalizationError)
      expect(() => normalizeIndonesianPhone("abc-def")).toThrow(PhoneNormalizationError)
    })
  })

  describe("buildGuestPaymentConfirmationMessage", () => {
    it("formats message with buyer name, display_id, items, Rupiah total, magic link, and manual fallback", () => {
      const result = buildGuestPaymentConfirmationMessage({
        buyerName: "Budi Santoso",
        displayId: "ID-20261202-0042",
        items: [
          { title: "Masker Medis 3-Ply (Box)", quantity: 2 },
          { title: "Alkohol Swab 70% (100 pcs)", quantity: 1 },
          { title: "Sarung Tangan Nitril (Box)", quantity: 3 },
          { title: "Kasa Steril 16x16", quantity: 4 },
        ],
        grossAmount: 145000,
        trackingToken: "ml1.eyJ2IjoxfQ.sig123",
        storefrontPublicUrl: "https://interdispo.id/",
      })

      expect(result.textBody).toContain("Budi Santoso")
      expect(result.textBody).toContain("ID-20261202-0042")
      expect(result.textBody).toContain("LUNAS")
      expect(result.textBody).toContain("Masker Medis 3-Ply (Box) x2")
      expect(result.textBody).toContain("Alkohol Swab 70% (100 pcs) x1")
      expect(result.textBody).toContain("Sarung Tangan Nitril (Box) x3")
      expect(result.textBody).toContain("+ 1 produk medis lainnya")
      expect(result.textBody).not.toContain("Kasa Steril 16x16")
      expect(result.textBody).toContain("Rp 145.000")
      expect(result.textBody).toContain(
        "https://interdispo.id/lacak-pesanan?order=ID-20261202-0042&token=ml1.eyJ2IjoxfQ.sig123"
      )
      expect(result.textBody).toContain("https://interdispo.id/lacak-pesanan")
      expect(result.textBody).toMatch(/WhatsApp|Email/i)

      // Zero prohibited term check
      expect(result.textBody.toLowerCase()).not.toContain(["b", "m", "h", "p"].join(""))

      // Structured template params for Meta
      expect(result.templateParams).toEqual({
        buyerName: "Budi Santoso",
        displayId: "ID-20261202-0042",
        itemSummary:
          "Masker Medis 3-Ply (Box) x2, Alkohol Swab 70% (100 pcs) x1, Sarung Tangan Nitril (Box) x3, + 1 produk medis lainnya",
        grossAmountFormatted: "Rp 145.000",
        paymentStatusLabel: "LUNAS (Pembayaran Diterima)",
        magicLinkUrl:
          "https://interdispo.id/lacak-pesanan?order=ID-20261202-0042&token=ml1.eyJ2IjoxfQ.sig123",
        manualTrackingUrl: "https://interdispo.id/lacak-pesanan",
      })
    })

    it("falls back to Pelanggan when buyerName is missing", () => {
      const result = buildGuestPaymentConfirmationMessage({
        buyerName: "",
        displayId: "ID-20261202-0099",
        items: [],
        grossAmount: 50000,
        trackingToken: "ml1.abc.def",
        storefrontPublicUrl: "https://interdispo.id",
      })

      expect(result.textBody).toContain("Halo Pelanggan,")
      expect(result.templateParams.buyerName).toBe("Pelanggan")
    })
  })

  describe("MockWhatsAppAdapter", () => {
    it("records sent messages and returns deterministic mock messageId", async () => {
      const adapter = new MockWhatsAppAdapter()
      const msg = buildGuestPaymentConfirmationMessage({
        buyerName: "Siti Aminah",
        displayId: "ID-20261202-0001",
        items: [{ title: "Spuit 3ml", quantity: 5 }],
        grossAmount: 75000,
        trackingToken: "ml1.test.token",
        storefrontPublicUrl: "https://interdispo.id",
      })

      const result = await adapter.sendMessage({
        toPhone: "6281234567890",
        textBody: msg.textBody,
        templateParams: msg.templateParams,
      })

      expect(result.provider).toBe("mock")
      expect(result.messageId).toMatch(/^mock_/)
      expect(adapter.getSentMessages()).toHaveLength(1)
      expect(adapter.getSentMessages()[0].toPhone).toBe("6281234567890")
    })
  })

  describe("WahaWhatsAppAdapter", () => {
    it("posts to /api/sendText with X-Api-Key, chatId @c.us, and applies jitter", async () => {
      const mockFetch = jest.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ id: "waha_msg_123" }),
      })) as unknown as typeof fetch
      const sleepSpy = jest.fn(async () => {})

      const adapter = new WahaWhatsAppAdapter({
        baseUrl: "http://waha:3000",
        apiKey: "secret-key",
        session: "interdispo",
        jitterRangeMs: [1500, 4000],
        fetchFn: mockFetch,
        sleepFn: sleepSpy,
      })

      const msg = buildGuestPaymentConfirmationMessage({
        buyerName: "Budi",
        displayId: "ID-20261202-0002",
        items: [{ title: "Masker Medis", quantity: 1 }],
        grossAmount: 25000,
        trackingToken: "ml1.x.y",
        storefrontPublicUrl: "https://interdispo.id",
      })

      const result = await adapter.sendMessage({
        toPhone: "6281234567890",
        textBody: msg.textBody,
        templateParams: msg.templateParams,
      })

      expect(sleepSpy).toHaveBeenCalledTimes(1)
      const jitterUsed = (sleepSpy.mock.calls[0] as unknown as [number])[0]
      expect(jitterUsed).toBeGreaterThanOrEqual(1500)
      expect(jitterUsed).toBeLessThanOrEqual(4000)

      expect(mockFetch).toHaveBeenCalledWith(
        "http://waha:3000/api/sendText",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            "X-Api-Key": "secret-key",
          }),
          body: JSON.stringify({
            session: "interdispo",
            chatId: "6281234567890@c.us",
            text: msg.textBody,
          }),
        })
      )
      expect(result).toEqual({
        provider: "waha",
        messageId: "waha_msg_123",
        rawResponse: { id: "waha_msg_123" },
      })
    })

    it("throws retryable WhatsAppSendError on HTTP 429 or 5xx", async () => {
      const mockFetch = jest.fn(async () => ({
        ok: false,
        status: 429,
        text: async () => "Too Many Requests",
      })) as unknown as typeof fetch

      const adapter = new WahaWhatsAppAdapter({
        baseUrl: "http://waha:3000",
        apiKey: "secret-key",
        session: "default",
        jitterRangeMs: [0, 0],
        fetchFn: mockFetch,
        sleepFn: async () => {},
      })

      await expect(
        adapter.sendMessage({
          toPhone: "6281234567890",
          textBody: "Halo",
          templateParams: {
            buyerName: "Budi",
            displayId: "ID-1",
            itemSummary: "Masker x1",
            grossAmountFormatted: "Rp 10.000",
            paymentStatusLabel: "LUNAS",
            magicLinkUrl: "https://interdispo.id/lacak-pesanan?order=ID-1&token=t",
            manualTrackingUrl: "https://interdispo.id/lacak-pesanan",
          },
        })
      ).rejects.toMatchObject({
        name: "WhatsAppSendError",
        retryable: true,
        statusCode: 429,
      })
    })

    it("throws non-retryable WhatsAppSendError on HTTP 400", async () => {
      const mockFetch = jest.fn(async () => ({
        ok: false,
        status: 400,
        text: async () => "Chat not found",
      })) as unknown as typeof fetch

      const adapter = new WahaWhatsAppAdapter({
        baseUrl: "http://waha:3000",
        apiKey: "secret-key",
        session: "default",
        jitterRangeMs: [0, 0],
        fetchFn: mockFetch,
        sleepFn: async () => {},
      })

      await expect(
        adapter.sendMessage({
          toPhone: "6281234567890",
          textBody: "Halo",
          templateParams: {
            buyerName: "Budi",
            displayId: "ID-1",
            itemSummary: "Masker x1",
            grossAmountFormatted: "Rp 10.000",
            paymentStatusLabel: "LUNAS",
            magicLinkUrl: "https://interdispo.id/lacak-pesanan?order=ID-1&token=t",
            manualTrackingUrl: "https://interdispo.id/lacak-pesanan",
          },
        })
      ).rejects.toMatchObject({
        name: "WhatsAppSendError",
        retryable: false,
        statusCode: 400,
      })
    })
  })

  describe("MetaWhatsAppAdapter", () => {
    it("posts Graph API v21.0 template payload with Bearer token", async () => {
      const mockFetch = jest.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          messaging_product: "whatsapp",
          messages: [{ id: "wamid.HBgM628123" }],
        }),
      })) as unknown as typeof fetch

      const adapter = new MetaWhatsAppAdapter({
        phoneNumberId: "1029384756",
        accessToken: "meta-token-xyz",
        templateName: "order_payment_confirmation",
        fetchFn: mockFetch,
      })

      const msg = buildGuestPaymentConfirmationMessage({
        buyerName: "Andi",
        displayId: "ID-20261202-0003",
        items: [{ title: "Perban Elastis", quantity: 2 }],
        grossAmount: 60000,
        trackingToken: "ml1.m.n",
        storefrontPublicUrl: "https://interdispo.id",
      })

      const result = await adapter.sendMessage({
        toPhone: "6281234567890",
        textBody: msg.textBody,
        templateParams: msg.templateParams,
      })

      expect(mockFetch).toHaveBeenCalledWith(
        "https://graph.facebook.com/v21.0/1029384756/messages",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer meta-token-xyz",
          }),
        })
      )

      const sentBody = JSON.parse(
        (((mockFetch as unknown as jest.Mock).mock.calls[0] as [string, RequestInit])[1]
          .body as string) || "{}"
      )
      expect(sentBody.messaging_product).toBe("whatsapp")
      expect(sentBody.type).toBe("template")
      expect(sentBody.to).toBe("6281234567890")
      expect(sentBody.template.name).toBe("order_payment_confirmation")
      expect(sentBody.template.language.code).toBe("id")
      expect(sentBody.template.components[0].type).toBe("body")
      expect(sentBody.template.components[0].parameters).toHaveLength(7)

      expect(result.provider).toBe("meta")
      expect(result.messageId).toBe("wamid.HBgM628123")
    })

    it("marks Meta error 131026 as non-retryable WhatsAppSendError", async () => {
      const mockFetch = jest.fn(async () => ({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: "Message undeliverable",
            code: 131026,
          },
        }),
      })) as unknown as typeof fetch

      const adapter = new MetaWhatsAppAdapter({
        phoneNumberId: "1029384756",
        accessToken: "meta-token-xyz",
        templateName: "order_payment_confirmation",
        fetchFn: mockFetch,
      })

      await expect(
        adapter.sendMessage({
          toPhone: "6281234567890",
          textBody: "Halo",
          templateParams: {
            buyerName: "Andi",
            displayId: "ID-3",
            itemSummary: "Perban x2",
            grossAmountFormatted: "Rp 60.000",
            paymentStatusLabel: "LUNAS",
            magicLinkUrl: "https://interdispo.id/lacak-pesanan?order=ID-3&token=t",
            manualTrackingUrl: "https://interdispo.id/lacak-pesanan",
          },
        })
      ).rejects.toBeInstanceOf(WhatsAppSendError)
    })
  })

  describe("getWhatsAppProvider factory", () => {
    it("defaults to mock when WA_PROVIDER is unset", () => {
      delete process.env.WA_PROVIDER
      expect(getWhatsAppProvider().provider).toBe("mock")
    })

    it("selects waha or meta based on WA_PROVIDER", () => {
      process.env.WA_PROVIDER = "waha"
      process.env.WAHA_BASE_URL = "http://waha:3000"
      expect(getWhatsAppProvider().provider).toBe("waha")

      process.env.WA_PROVIDER = "meta"
      process.env.META_WA_PHONE_NUMBER_ID = "12345"
      process.env.META_WA_ACCESS_TOKEN = "token"
      expect(getWhatsAppProvider().provider).toBe("meta")
    })
  })
})
