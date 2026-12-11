import {
  LiveMidtransProvider,
  computeMidtransSignature,
} from "../../src/lib/providers/midtrans/live-midtrans"

describe("LiveMidtransProvider (HTTP Core API & signature)", () => {
  const originalFetch = global.fetch
  const prevProd = process.env.MIDTRANS_IS_PRODUCTION

  afterEach(() => {
    global.fetch = originalFetch
    if (prevProd === undefined) delete process.env.MIDTRANS_IS_PRODUCTION
    else process.env.MIDTRANS_IS_PRODUCTION = prevProd
  })

  test("charges QRIS, VA BCA, Mandiri echannel, Permata, GoPay, ShopeePay, and CC against sandbox/production URL", async () => {
    const mockFetch = jest.fn(async (_url: string, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body ?? "{}")) as { payment_type?: string }
      return {
        ok: true,
        status: 201,
        json: async () => ({
          transaction_id: "trx_live_1",
          order_id: "IDP-1-1",
          payment_type: payload.payment_type,
          transaction_status: "pending",
          gross_amount: "112000.00",
          qr_string: "000201",
          va_numbers: [{ bank: "bca", va_number: "700010002" }],
          permata_va_number: "880010002",
          biller_code: "70012",
          bill_key: "998877",
          redirect_url: "https://midtrans.test/3ds",
          actions: [
            { name: "generate-qr-code", url: "https://midtrans.test/qr.png" },
            { name: "deeplink-redirect", url: "gopay://pay" },
          ],
        }),
      }
    })
    global.fetch = mockFetch as unknown as typeof fetch

    process.env.MIDTRANS_IS_PRODUCTION = "false"
    const provider = new LiveMidtransProvider("SB-Mid-server-secret")

    const baseInput = {
      orderId: "ord_1",
      displayId: "IDP-1",
      attemptNo: 1,
      midtransOrderId: "IDP-1-1",
      grossAmount: 112000,
      expiryMinutes: 15,
      customer: { name: "Budi", email: "budi@example.com", phone: "08123" },
      items: [{ id: "item_1", title: "Masker", sku: "MSK", price: 50000, quantity: 2 }],
    }

    const qris = await provider.charge({ ...baseInput, channel: "qris" })
    expect(qris.instruction.qr_code_url).toBe("https://midtrans.test/qr.png")
    expect(mockFetch).toHaveBeenCalledWith(
      "https://api.sandbox.midtrans.com/v2/charge",
      expect.objectContaining({ method: "POST" })
    )

    const bca = await provider.charge({ ...baseInput, channel: "va_bca" })
    expect(bca.instruction.va_number).toBe("700010002")

    const mandiri = await provider.charge({ ...baseInput, channel: "va_mandiri" })
    expect(mandiri.instruction.biller_code).toBe("70012")

    const permata = await provider.charge({ ...baseInput, channel: "va_permata" })
    expect(permata.instruction.va_number).toBe("700010002")

    const gopay = await provider.charge({ ...baseInput, channel: "gopay" })
    expect(gopay.instruction.deeplink_url).toBe("gopay://pay")

    await provider.charge({ ...baseInput, channel: "shopeepay" })
    const cc = await provider.charge({ ...baseInput, channel: "cc", cardTokenId: "tok_123" })
    expect(cc.instruction.redirect_url).toBe("https://midtrans.test/3ds")
  })

  test("throws detailed error when charge, getStatus, or cancel returns non-OK HTTP", async () => {
    process.env.MIDTRANS_IS_PRODUCTION = "true"
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      json: async () => ({ status_message: "Invalid card", validation_messages: ["token_id required"] }),
    })) as unknown as typeof fetch

    const provider = new LiveMidtransProvider("Mid-server-prod")
    await expect(
      provider.charge({
        orderId: "ord_1",
        displayId: "IDP-1",
        attemptNo: 1,
        midtransOrderId: "IDP-1-1",
        channel: "qris",
        grossAmount: 50000,
        expiryMinutes: 15,
        customer: { name: "A", email: "a@b.com", phone: "081" },
        items: [{ id: "1", title: "A", sku: "A", price: 50000, quantity: 1 }],
      })
    ).rejects.toMatchObject({
      name: "MidtransChargeError",
      code: "PAYMENT_REJECTED",
      providerStatus: 400,
      providerMessage: "Invalid card (token_id required)",
    })

    await expect(provider.getStatus("IDP-1-1")).rejects.toThrow(/Midtrans status failed/)
    await expect(provider.cancel("IDP-1-1")).rejects.toThrow(/Midtrans cancel failed/)
  })

  test("getStatus, cancel, and verifyWebhookSignature work on valid responses", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          transaction_id: "trx_s",
          order_id: "IDP-1-1",
          transaction_status: "settlement",
          payment_type: "qris",
          gross_amount: "50000.00",
          fraud_status: "accept",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ order_id: "IDP-1-1", transaction_status: "cancel" }),
      }) as unknown as typeof fetch

    const provider = new LiveMidtransProvider("secret_key")
    await expect(provider.getStatus("IDP-1-1")).resolves.toMatchObject({
      transaction_status: "settlement",
      gross_amount: 50000,
    })
    await expect(provider.cancel("IDP-1-1")).resolves.toMatchObject({
      transaction_status: "cancel",
    })

    const sig = computeMidtransSignature("IDP-1-1", "200", "50000.00", "secret_key")
    expect(
      provider.verifyWebhookSignature({
        order_id: "IDP-1-1",
        status_code: "200",
        gross_amount: "50000.00",
        transaction_status: "settlement",
        signature_key: sig,
      })
    ).toBe(true)
    expect(
      provider.verifyWebhookSignature({
        order_id: "IDP-1-1",
        status_code: "200",
        gross_amount: "50000.00",
        transaction_status: "settlement",
      })
    ).toBe(false)
  })
})
