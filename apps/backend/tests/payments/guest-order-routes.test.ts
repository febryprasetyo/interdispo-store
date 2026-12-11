import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

const mockCharge = jest.fn()
const mockCancel = jest.fn()
jest.mock("../../src/lib/payments", () => {
  const { GuestOrderError } = jest.requireActual("../../src/lib/payments/guest-order-error")
  return {
    GuestOrderError,
    chargeGuestOrder: (...args: unknown[]) => mockCharge(...args),
    cancelGuestOrder: (...args: unknown[]) => mockCancel(...args),
  }
})

import { GuestOrderError } from "../../src/lib/payments/guest-order-error"
import { MidtransChargeError } from "../../src/lib/providers/midtrans/errors"
import { POST as chargePost } from "../../src/api/store/interdispo/guest-orders/[display_id]/charge/route"
import { POST as cancelPost } from "../../src/api/store/interdispo/guest-orders/[display_id]/cancel/route"

function call(
  handler: (req: MedusaRequest, res: MedusaResponse) => Promise<void>,
  opts: { displayId?: string; body?: unknown; query?: Record<string, string>; headers?: Record<string, string>; customerId?: string }
) {
  const out = { status: 0, body: null as unknown }
  const res = {
    status(code: number) {
      out.status = code
      return res
    },
    json(payload: unknown) {
      out.body = payload
      return res
    },
  }
  const req = {
    params: { display_id: opts.displayId ?? "IDP-20261208-0001" },
    body: opts.body,
    query: opts.query ?? {},
    headers: opts.headers ?? {},
    ...(opts.customerId ? { auth_context: { actor_type: "customer", actor_id: opts.customerId } } : {}),
  }
  return handler(req as unknown as MedusaRequest, res as unknown as MedusaResponse).then(() => out)
}

const ERROR_SHAPE = { type: expect.any(String), code: expect.any(String), message: expect.any(String) }

describe("POST /store/interdispo/guest-orders/:display_id/charge", () => {
  beforeEach(() => jest.clearAllMocks())

  test("400 INVALID_CHARGE_INPUT for an unknown channel, without charging", async () => {
    const out = await call(chargePost, { body: { channel: "bitcoin" } })
    expect(out.status).toBe(400)
    expect(out.body).toMatchObject({ ...ERROR_SHAPE, code: "INVALID_CHARGE_INPUT" })
    expect(mockCharge).not.toHaveBeenCalled()
  })

  test("passes token from body, customer id from auth context", async () => {
    mockCharge.mockResolvedValue({ attempt: { id: "pa_1" }, paymentMode: "mock" })
    const out = await call(chargePost, { body: { channel: "qris", token: "tok_body" }, customerId: "cus_1" })
    expect(out.status).toBe(200)
    expect(mockCharge).toHaveBeenCalledWith(
      expect.objectContaining({ displayId: "IDP-20261208-0001", channel: "qris", token: "tok_body", customerId: "cus_1" })
    )
  })

  test.each([
    [409, "PAYMENT_IN_PROGRESS"],
    [409, "ORDER_ALREADY_PAID"],
    [502, "PAYMENT_CANCEL_FAILED"],
    [403, "GUEST_TOKEN_INVALID"],
  ])("maps GuestOrderError %s %s to the same status and error shape", async (status, code) => {
    mockCharge.mockRejectedValue(new GuestOrderError(status, code, "pesan"))
    const out = await call(chargePost, { body: { channel: "qris" } })
    expect(out.status).toBe(status)
    expect(out.body).toEqual({ type: "invalid_data", code, message: "pesan" })
  })

  test("500 CHARGE_FAILED hides internal errors", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {})
    mockCharge.mockRejectedValue(new Error("connection refused at 10.0.0.5"))
    const out = await call(chargePost, { body: { channel: "qris" } })
    expect(out.status).toBe(500)
    expect(out.body).toMatchObject({ ...ERROR_SHAPE, code: "CHARGE_FAILED" })
    expect(JSON.stringify(out.body)).not.toContain("10.0.0.5")
    spy.mockRestore()
  })

  test("502 with a customer-safe message when Midtrans rejects the charge", async () => {
    const spy = jest.spyOn(console, "warn").mockImplementation(() => {})
    mockCharge.mockRejectedValue(
      new MidtransChargeError("PAYMENT_CHANNEL_NOT_ACTIVE", 402, "Payment channel is not activated.")
    )
    const out = await call(chargePost, { body: { channel: "qris" } })
    expect(out.status).toBe(502)
    expect(out.body).toMatchObject({ code: "PAYMENT_CHANNEL_NOT_ACTIVE" })
    expect(JSON.stringify(out.body)).not.toContain("not activated")
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("Payment channel is not activated."))
    spy.mockRestore()
  })
})

describe("POST /store/interdispo/guest-orders/:display_id/cancel", () => {
  beforeEach(() => jest.clearAllMocks())

  test("200 with the cancel result; token accepted from body, query or header", async () => {
    mockCancel.mockResolvedValue({ displayId: "IDP-20261208-0001", status: "canceled", alreadyCanceled: false })

    for (const opts of [
      { body: { token: "t_body" } },
      { body: undefined, query: { token: "t_query" } },
      { body: {}, headers: { "x-guest-token": "t_header" } },
    ]) {
      const out = await call(cancelPost, opts)
      expect(out.status).toBe(200)
      expect(out.body).toMatchObject({ status: "canceled" })
    }
    expect(mockCancel.mock.calls.map(([arg]) => (arg as { token?: string }).token)).toEqual([
      "t_body",
      "t_query",
      "t_header",
    ])
  })

  test("400 INVALID_CANCEL_INPUT when display id is missing", async () => {
    const out = await call(cancelPost, { displayId: "  " })
    expect(out.status).toBe(400)
    expect(out.body).toMatchObject({ ...ERROR_SHAPE, code: "INVALID_CANCEL_INPUT" })
    expect(mockCancel).not.toHaveBeenCalled()
  })

  test("409 ORDER_ALREADY_PAID is passed through with the standard error shape", async () => {
    mockCancel.mockRejectedValue(new GuestOrderError(409, "ORDER_ALREADY_PAID", "Pesanan sudah lunas."))
    const out = await call(cancelPost, { body: { token: "t" } })
    expect(out.status).toBe(409)
    expect(out.body).toEqual({ type: "invalid_data", code: "ORDER_ALREADY_PAID", message: "Pesanan sudah lunas." })
  })

  test("500 CANCEL_FAILED hides internal errors", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {})
    mockCancel.mockRejectedValue(new Error("pg: deadlock detected"))
    const out = await call(cancelPost, { body: { token: "t" } })
    expect(out.status).toBe(500)
    expect(out.body).toMatchObject({ ...ERROR_SHAPE, code: "CANCEL_FAILED" })
    expect(JSON.stringify(out.body)).not.toContain("deadlock")
    spy.mockRestore()
  })
})
