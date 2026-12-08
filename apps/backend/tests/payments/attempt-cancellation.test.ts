const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({ query: mockQuery }),
}))

const mockCancel = jest.fn()
const mockGetStatus = jest.fn()
const mockProcessNotification = jest.fn()
jest.mock("../../src/lib/providers/midtrans", () => {
  const actual = jest.requireActual("../../src/lib/providers/midtrans")
  return {
    mapMidtransStatus: actual.mapMidtransStatus,
    getPaymentGatewayProvider: () => ({ cancel: mockCancel, getStatus: mockGetStatus }),
    processMidtransNotification: (...args: unknown[]) => mockProcessNotification(...args),
  }
})

import { cancelPendingAttemptsAtGateway } from "../../src/lib/payments/attempt-cancellation"
import { GuestOrderError } from "../../src/lib/payments/guest-order-error"

function pendingRows(...ids: string[]) {
  return { rows: ids.map((id, i) => ({ id: `pa_${i + 1}`, midtrans_order_id: id })) }
}

function localUpdates() {
  return mockQuery.mock.calls.filter(([sql]) => String(sql).includes("UPDATE interdispo_payment_attempts"))
}

describe("cancelPendingAttemptsAtGateway (FR-04 Ganti Metode / FR-05 Batalkan)", () => {
  beforeEach(() => {
    mockQuery.mockReset()
    mockCancel.mockReset()
    mockGetStatus.mockReset()
    mockProcessNotification.mockReset()
  })

  test("does nothing when the order has no pending attempt", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] })
    await cancelPendingAttemptsAtGateway("ord_1")
    expect(mockCancel).not.toHaveBeenCalled()
    expect(localUpdates()).toHaveLength(0)
  })

  test("cancels every pending attempt at Midtrans, then marks it cancel locally", async () => {
    mockQuery.mockResolvedValueOnce(pendingRows("IDP-1-1")).mockResolvedValue({ rows: [] })
    mockCancel.mockResolvedValue({ order_id: "IDP-1-1", transaction_status: "cancel" })

    await cancelPendingAttemptsAtGateway("ord_1")

    expect(mockCancel).toHaveBeenCalledWith("IDP-1-1")
    expect(localUpdates()).toHaveLength(1)
    expect(localUpdates()[0][1]).toEqual(["pa_1", "cancel"])
  })

  test("refuses with 409 and records the payment when the old attempt was already paid", async () => {
    mockQuery.mockResolvedValueOnce(pendingRows("IDP-1-1")).mockResolvedValue({ rows: [] })
    mockCancel.mockRejectedValue(new Error("Midtrans cancel failed (412)"))
    mockGetStatus.mockResolvedValue({
      transaction_id: "trx_1",
      order_id: "IDP-1-1",
      transaction_status: "settlement",
      payment_type: "bank_transfer",
      gross_amount: 150000,
      raw_response: {},
    })

    const err = await cancelPendingAttemptsAtGateway("ord_1").catch((e) => e)

    expect(err).toBeInstanceOf(GuestOrderError)
    expect(err).toMatchObject({ status: 409, code: "ORDER_ALREADY_PAID" })
    expect(mockProcessNotification).toHaveBeenCalledWith(
      expect.objectContaining({ order_id: "IDP-1-1", transaction_status: "settlement", gross_amount: "150000" })
    )
    expect(localUpdates()).toHaveLength(0)
  })

  test.each(["expire", "cancel", "deny"])(
    "continues when the gateway already reports '%s' and stores that status locally",
    async (gatewayStatus) => {
      mockQuery.mockResolvedValueOnce(pendingRows("IDP-1-1")).mockResolvedValue({ rows: [] })
      mockCancel.mockRejectedValue(new Error("Midtrans cancel failed (412)"))
      mockGetStatus.mockResolvedValue({
        transaction_id: null,
        order_id: "IDP-1-1",
        transaction_status: gatewayStatus,
        payment_type: "qris",
        gross_amount: 150000,
        raw_response: {},
      })

      await cancelPendingAttemptsAtGateway("ord_1")

      expect(localUpdates()[0][1]).toEqual(["pa_1", gatewayStatus])
      expect(mockProcessNotification).not.toHaveBeenCalled()
    }
  )

  test("fails safe with 502 when the attempt is still pending at the gateway", async () => {
    mockQuery.mockResolvedValueOnce(pendingRows("IDP-1-1")).mockResolvedValue({ rows: [] })
    mockCancel.mockRejectedValue(new Error("timeout"))
    mockGetStatus.mockResolvedValue({
      transaction_id: null,
      order_id: "IDP-1-1",
      transaction_status: "pending",
      payment_type: "qris",
      gross_amount: 150000,
      raw_response: {},
    })

    await expect(cancelPendingAttemptsAtGateway("ord_1")).rejects.toMatchObject({
      status: 502,
      code: "PAYMENT_CANCEL_FAILED",
    })
    expect(localUpdates()).toHaveLength(0)
  })

  test("fails safe with 502 when the gateway status cannot be read", async () => {
    mockQuery.mockResolvedValueOnce(pendingRows("IDP-1-1")).mockResolvedValue({ rows: [] })
    mockCancel.mockRejectedValue(new Error("network down"))
    mockGetStatus.mockRejectedValue(new Error("network down"))

    await expect(cancelPendingAttemptsAtGateway("ord_1")).rejects.toMatchObject({
      status: 502,
      code: "PAYMENT_CANCEL_FAILED",
    })
    expect(localUpdates()).toHaveLength(0)
  })
})
