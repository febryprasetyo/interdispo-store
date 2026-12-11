import { LiveMidtransProvider } from "../../src/lib/providers/midtrans/live-midtrans"
import { MidtransChargeError, assertChargeAccepted } from "../../src/lib/providers/midtrans/errors"

const chargeInput = {
  orderId: "ord_1",
  displayId: "IDP-1",
  attemptNo: 1,
  midtransOrderId: "IDP-1-1",
  channel: "qris" as const,
  grossAmount: 50000,
  expiryMinutes: 15,
  customer: { name: "A", email: "a@b.com", phone: "081" },
  items: [{ id: "1", title: "A", sku: "A", price: 50000, quantity: 1 }],
}

describe("assertChargeAccepted", () => {
  test.each([
    [200, { status_code: "201" }],
    [200, { status_code: "200" }],
    [201, {}],
  ])("accepts HTTP %s with body %j", (http, body) => {
    expect(() => assertChargeAccepted(http, body)).not.toThrow()
  })

  test.each([
    [200, { status_code: "402", status_message: "Payment channel is not activated." }, "PAYMENT_CHANNEL_NOT_ACTIVE", 402],
    [200, { status_code: "402", status_message: "Something else" }, "PAYMENT_CHANNEL_NOT_ACTIVE", 402],
    [200, { status_code: "401", status_message: "Access denied" }, "PAYMENT_GATEWAY_UNAVAILABLE", 401],
    [200, { status_code: "500", status_message: "Internal error" }, "PAYMENT_GATEWAY_UNAVAILABLE", 500],
    [200, { status_code: "202", status_message: "Deny by Bank" }, "PAYMENT_REJECTED", 202],
    [400, { status_message: "Bad request" }, "PAYMENT_REJECTED", 400],
    [503, {}, "PAYMENT_GATEWAY_UNAVAILABLE", 503],
  ])("rejects HTTP %s with body %j as %s", (http, body, code, providerStatus) => {
    try {
      assertChargeAccepted(http, body)
      throw new Error("expected to throw")
    } catch (err) {
      expect(err).toBeInstanceOf(MidtransChargeError)
      expect(err).toMatchObject({ code, providerStatus })
      expect((err as Error).message).not.toMatch(/Midtrans|status_code/)
    }
  })
})

describe("LiveMidtransProvider.charge with HTTP 200 rejection", () => {
  const originalFetch = global.fetch
  afterEach(() => {
    global.fetch = originalFetch
  })

  test("does not treat a body status_code 402 as a pending transaction", async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        status_code: "402",
        status_message: "Payment channel is not activated.",
        id: "abc",
      }),
    })) as unknown as typeof fetch
    const provider = new LiveMidtransProvider("Mid-server-prod")
    await expect(provider.charge(chargeInput)).rejects.toMatchObject({
      code: "PAYMENT_CHANNEL_NOT_ACTIVE",
      providerMessage: "Payment channel is not activated.",
    })
  })

  test("non-JSON error bodies still raise a charge error", async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError("Unexpected token <")
      },
    })) as unknown as typeof fetch
    const provider = new LiveMidtransProvider("Mid-server-prod")
    await expect(provider.charge(chargeInput)).rejects.toMatchObject({ code: "PAYMENT_GATEWAY_UNAVAILABLE" })
  })
})
