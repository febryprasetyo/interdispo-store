const mockClientQuery = jest.fn()
const mockRelease = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    connect: async () => ({ query: mockClientQuery, release: mockRelease }),
  }),
}))

const mockLoadAuthorizedOrder = jest.fn()
jest.mock("../../src/lib/payments/guest-order-service", () => ({
  loadAuthorizedOrder: (...args: unknown[]) => mockLoadAuthorizedOrder(...args),
}))

const mockCancelAtGateway = jest.fn()
jest.mock("../../src/lib/payments/attempt-cancellation", () => ({
  cancelPendingAttemptsAtGateway: (...args: unknown[]) => mockCancelAtGateway(...args),
}))

const mockReleaseAndCancel = jest.fn()
jest.mock("../../src/lib/providers/midtrans", () => ({
  releaseReservationsAndCancelOrder: (...args: unknown[]) => mockReleaseAndCancel(...args),
}))

const mockSyncMedusa = jest.fn()
jest.mock("../../src/lib/checkout/medusa-order-sync", () => ({
  syncMedusaOrderPayment: (...args: unknown[]) => mockSyncMedusa(...args),
}))

import { cancelGuestOrder } from "../../src/lib/payments/guest-order-cancel"
import { GuestOrderError } from "../../src/lib/payments/guest-order-error"

function orderRow(overrides: Record<string, unknown> = {}) {
  return {
    order_id: "ord_1",
    display_id: "IDP-20261208-0001",
    payment_status: "pending",
    order_status: "pending",
    order_metadata: { gross_amount: 150000 },
    ...overrides,
  }
}

function sqlCalls() {
  return mockClientQuery.mock.calls.map(([sql]) => String(sql).trim().split(/\s+/)[0])
}

describe("cancelGuestOrder (FR-05 Batalkan & Kembalikan ke Keranjang)", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockClientQuery.mockImplementation(async (sql: string) =>
      String(sql).includes("FOR UPDATE") ? { rows: [{ payment_status: "pending" }] } : { rows: [] }
    )
    mockCancelAtGateway.mockResolvedValue(undefined)
  })

  test("cancels at the gateway first, then releases stock and cancels the order in one transaction", async () => {
    mockLoadAuthorizedOrder.mockResolvedValue(orderRow())

    const res = await cancelGuestOrder({ displayId: "IDP-20261208-0001", token: "tok" })

    expect(res).toEqual({ displayId: "IDP-20261208-0001", status: "canceled", alreadyCanceled: false })
    expect(mockLoadAuthorizedOrder).toHaveBeenCalledWith("IDP-20261208-0001", "tok", undefined)
    expect(mockCancelAtGateway).toHaveBeenCalledWith("ord_1")
    expect(mockCancelAtGateway.mock.invocationCallOrder[0]).toBeLessThan(
      mockReleaseAndCancel.mock.invocationCallOrder[0]
    )
    expect(mockReleaseAndCancel).toHaveBeenCalledWith(expect.anything(), "ord_1", "cancel")
    expect(mockSyncMedusa).toHaveBeenCalledWith(expect.anything(), "ord_1", "cancel", 150000)
    expect(sqlCalls()).toEqual(["BEGIN", "SELECT", "COMMIT"])
    expect(mockRelease).toHaveBeenCalledTimes(1)
  })

  test("is idempotent for an already-cancelled order", async () => {
    mockLoadAuthorizedOrder.mockResolvedValue(orderRow({ order_status: "canceled" }))

    const res = await cancelGuestOrder({ displayId: "IDP-20261208-0001", token: "tok" })

    expect(res.alreadyCanceled).toBe(true)
    expect(mockCancelAtGateway).not.toHaveBeenCalled()
    expect(mockReleaseAndCancel).not.toHaveBeenCalled()
  })

  test("refuses a paid order with 409 and touches nothing", async () => {
    mockLoadAuthorizedOrder.mockResolvedValue(orderRow({ payment_status: "settlement" }))

    await expect(cancelGuestOrder({ displayId: "IDP-20261208-0001", token: "tok" })).rejects.toMatchObject({
      status: 409,
      code: "ORDER_ALREADY_PAID",
    })
    expect(mockCancelAtGateway).not.toHaveBeenCalled()
    expect(mockReleaseAndCancel).not.toHaveBeenCalled()
  })

  test("keeps the order and stock when the gateway cancel fails", async () => {
    mockLoadAuthorizedOrder.mockResolvedValue(orderRow())
    mockCancelAtGateway.mockRejectedValue(new GuestOrderError(502, "PAYMENT_CANCEL_FAILED", "x"))

    await expect(cancelGuestOrder({ displayId: "IDP-20261208-0001", token: "tok" })).rejects.toMatchObject({
      status: 502,
    })
    expect(mockReleaseAndCancel).not.toHaveBeenCalled()
    expect(mockClientQuery).not.toHaveBeenCalled()
  })

  test("rolls back when a settlement webhook landed before the row lock", async () => {
    mockLoadAuthorizedOrder.mockResolvedValue(orderRow())
    mockClientQuery.mockImplementation(async (sql: string) =>
      String(sql).includes("FOR UPDATE") ? { rows: [{ payment_status: "settlement" }] } : { rows: [] }
    )

    await expect(cancelGuestOrder({ displayId: "IDP-20261208-0001", token: "tok" })).rejects.toMatchObject({
      status: 409,
      code: "ORDER_ALREADY_PAID",
    })
    expect(mockReleaseAndCancel).not.toHaveBeenCalled()
    expect(sqlCalls()).toEqual(["BEGIN", "SELECT", "ROLLBACK"])
    expect(mockRelease).toHaveBeenCalledTimes(1)
  })

  test("propagates authorization failures (wrong token) without cancelling", async () => {
    mockLoadAuthorizedOrder.mockRejectedValue(new GuestOrderError(403, "GUEST_TOKEN_INVALID", "x"))

    await expect(cancelGuestOrder({ displayId: "IDP-20261208-0001", token: "bad" })).rejects.toMatchObject({
      status: 403,
    })
    expect(mockCancelAtGateway).not.toHaveBeenCalled()
  })
})
