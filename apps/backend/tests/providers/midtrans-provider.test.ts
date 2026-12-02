import type { PaymentChannel } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import {
  LiveMidtransProvider,
  MockMidtransProvider,
  computeMidtransSignature,
  resetProviderWarningForTests,
  resolveMidtransMode,
} from "../../src/lib/providers/midtrans"

describe("Midtrans provider factory & signature verification", () => {
  test("forces mock mode with [provider-warning] when key is empty or CHANGE_ME*", () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {})
    resetProviderWarningForTests()
    expect(resolveMidtransMode("live", "")).toBe("mock")
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain("[provider-warning]")

    expect(resolveMidtransMode("live", "CHANGE_ME_SERVER_KEY")).toBe("mock")
    expect(resolveMidtransMode("live", "SB-Mid-server-valid-key")).toBe("live")
    warnSpy.mockRestore()
  })

  test("LiveMidtransProvider verifies SHA-512 signature_key accurately", () => {
    const serverKey = "SB-Mid-server-secret-test"
    const live = new LiveMidtransProvider(serverKey)
    const validSig = computeMidtransSignature("IDP-20261201-0001-1", "200", "150000.00", serverKey)

    expect(
      live.verifyWebhookSignature({
        order_id: "IDP-20261201-0001-1",
        status_code: "200",
        gross_amount: "150000.00",
        transaction_status: "settlement",
        signature_key: validSig,
      })
    ).toBe(true)

    expect(
      live.verifyWebhookSignature({
        order_id: "IDP-20261201-0001-1",
        status_code: "200",
        gross_amount: "150000.00",
        transaction_status: "settlement",
        signature_key: "deadbeef",
      })
    ).toBe(false)
  })
})

describe("MockMidtransProvider Core API v2 payload parity", () => {
  const provider = new MockMidtransProvider()
  const baseInput = {
    orderId: "ord_1",
    displayId: "IDP-20261201-0001",
    attemptNo: 1,
    midtransOrderId: "IDP-20261201-0001-1",
    grossAmount: 150000,
    expiryMinutes: 15,
    customer: { name: "Budi", email: "budi@example.com", phone: "08123456789" },
    items: [{ id: "item_1", title: "Masker Medis", sku: "MSK-01", price: 150000, quantity: 1 }],
  }

  test("qris returns EMVCo qr_string and acquirer=gopay", async () => {
    const res = await provider.charge({ ...baseInput, channel: "qris" })
    expect(res.payment_type).toBe("qris")
    expect(res.raw_response.acquirer).toBe("gopay")
    expect(typeof res.instruction.qr_string).toBe("string")
    expect(res.instruction.qr_string?.startsWith("000201")).toBe(true)
  })

  test.each(["va_bca", "va_bni", "va_bri"] as PaymentChannel[])(
    "%s returns bank_transfer with va_numbers",
    async (channel) => {
      const res = await provider.charge({ ...baseInput, channel, expiryMinutes: 120 })
      expect(res.payment_type).toBe("bank_transfer")
      expect(Array.isArray(res.raw_response.va_numbers)).toBe(true)
      expect(res.instruction.va_number).toBeTruthy()
    }
  )

  test("va_mandiri returns echannel with biller_code 70012 and 12-digit bill_key", async () => {
    const res = await provider.charge({ ...baseInput, channel: "va_mandiri", expiryMinutes: 120 })
    expect(res.payment_type).toBe("echannel")
    expect(res.instruction.biller_code).toBe("70012")
    expect(res.instruction.bill_key).toMatch(/^\d{12}$/)
  })

  test("va_permata returns permata_va_number", async () => {
    const res = await provider.charge({ ...baseInput, channel: "va_permata", expiryMinutes: 120 })
    expect(res.payment_type).toBe("permata")
    expect(typeof res.raw_response.permata_va_number).toBe("string")
    expect(res.instruction.va_number).toBe(res.raw_response.permata_va_number)
  })

  test.each(["gopay", "shopeepay"] as PaymentChannel[])(
    "%s returns actions with generate-qr-code and deeplink-redirect",
    async (channel) => {
      const res = await provider.charge({ ...baseInput, channel })
      expect(res.payment_type).toBe(channel)
      const actions = res.raw_response.actions as Array<{ name: string }>
      expect(actions.map((a) => a.name)).toEqual(["generate-qr-code", "deeplink-redirect"])
      expect(res.instruction.deeplink_url).toBeTruthy()
    }
  )
})
