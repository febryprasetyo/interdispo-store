const mockSendMessage = jest.fn()

jest.mock("../../src/lib/notifications/index", () => ({
  getWhatsAppProvider: () => ({
    provider: "waha",
    sendMessage: (...args: unknown[]) => mockSendMessage(...args),
  }),
}))

import {
  getWahaSessionStatus,
  performWahaSessionAction,
  sendWahaTestMessage,
} from "../../src/lib/notifications/waha-admin-service"

describe("waha-admin-service", () => {
  const prevEnv = { ...process.env }

  beforeEach(() => {
    jest.clearAllMocks()
    process.env.WA_PROVIDER = "waha"
    process.env.WAHA_BASE_URL = "http://waha:3000"
    process.env.WAHA_API_KEY = "test-waha-key"
    process.env.WAHA_SESSION = "default"
  })

  afterAll(() => {
    process.env = prevEnv
  })

  it("returns NOT_CONFIGURED when WAHA_BASE_URL is empty", async () => {
    process.env.WAHA_BASE_URL = ""
    const res = await getWahaSessionStatus()
    expect(res.status).toBe("NOT_CONFIGURED")
    expect(res.baseUrlConfigured).toBe(false)
  })

  it("returns WORKING with connected phone info", async () => {
    const mockFetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        status: "WORKING",
        me: { id: "6281120004700@c.us", pushName: "Interdispo Official" },
      }),
    })) as unknown as typeof fetch

    const res = await getWahaSessionStatus(mockFetch)
    expect(res.status).toBe("WORKING")
    expect(res.reachable).toBe(true)
    expect(res.me).toEqual({
      id: "6281120004700@c.us",
      pushName: "Interdispo Official",
    })
    expect(res.qrDataUrl).toBeNull()
  })

  it("fetches QR code data URL when session status is SCAN_QR_CODE", async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ status: "SCAN_QR_CODE", me: null }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => "image/png" },
        arrayBuffer: async () => Uint8Array.from([1, 2, 3]).buffer,
      }) as unknown as typeof fetch

    const res = await getWahaSessionStatus(mockFetch)
    expect(res.status).toBe("SCAN_QR_CODE")
    expect(res.qrDataUrl).toMatch(/^data:image\/png;base64,/)
  })

  it("starts session and returns refreshed status", async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 201 })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ status: "STARTING", me: null }),
      }) as unknown as typeof fetch

    const res = await performWahaSessionAction("start", mockFetch)
    expect(res.status).toBe("STARTING")
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })

  it("normalizes phone and sends test message through active provider", async () => {
    mockSendMessage.mockResolvedValueOnce({ messageId: "waha_msg_1", provider: "waha" })

    const res = await sendWahaTestMessage("0812-3456-7890")
    expect(res).toEqual({
      ok: true,
      provider: "waha",
      toPhone: "6281234567890",
      messageId: "waha_msg_1",
    })
    expect(mockSendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        toPhone: "6281234567890",
      })
    )
  })
})
