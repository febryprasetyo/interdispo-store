const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
  }),
}))

const mockGetStatus = jest.fn()
jest.mock("../../src/lib/providers/midtrans", () => {
  const actual = jest.requireActual("../../src/lib/providers/midtrans")
  return {
    ...actual,
    getPaymentGatewayProvider: () => ({
      mode: "mock",
      getStatus: (...args: unknown[]) => mockGetStatus(...args),
    }),
    processMidtransNotification: jest.fn(),
  }
})

const mockReleaseExpiredOrders = jest.fn()
jest.mock("../../src/lib/checkout/expired-orders-service", () => ({
  releaseExpiredOrders: (...args: unknown[]) => mockReleaseExpiredOrders(...args),
}))

import { reconcilePendingPayments } from "../../src/lib/checkout/reconciliation-service"
import { processMidtransNotification } from "../../src/lib/providers/midtrans"
import reconcileJob, {
  config as reconcileJobConfig,
} from "../../src/jobs/reconcile-pending-payments"
import releaseExpiredJob, {
  config as releaseJobConfig,
} from "../../src/jobs/release-expired-orders"

const mockProcessNotification = processMidtransNotification as jest.Mock

describe("reconcilePendingPayments (A3 reconciliation cron)", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test("returns zero counts when no pending attempts exceed minAgeMinutes", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] })

    const res = await reconcilePendingPayments({ limit: 25, minAgeMinutes: 5 })

    expect(res).toEqual({
      checkedAttempts: 0,
      reconciledSettled: 0,
      reconciledTerminated: 0,
      stillPending: 0,
      errorCount: 0,
    })
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), [5, 25])
    expect(mockGetStatus).not.toHaveBeenCalled()
  })

  test("reconciles settlement, expire/cancel, skips still-pending, and isolates errors", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        { attempt_id: "pa_1", order_id: "ord_1", display_id: "IDP-1", midtrans_order_id: "IDP-1-1", gross_amount: "50000" },
        { attempt_id: "pa_2", order_id: "ord_2", display_id: "IDP-2", midtrans_order_id: "IDP-2-1", gross_amount: "75000" },
        { attempt_id: "pa_3", order_id: "ord_3", display_id: "IDP-3", midtrans_order_id: "IDP-3-1", gross_amount: "90000" },
        { attempt_id: "pa_4", order_id: "ord_4", display_id: "IDP-4", midtrans_order_id: "IDP-4-1", gross_amount: "40000" },
      ],
    })

    mockGetStatus
      .mockResolvedValueOnce({
        transaction_status: "settlement",
        fraud_status: "accept",
        transaction_id: "trx_1",
        gross_amount: 50000,
        raw_response: { status_code: "200" },
      })
      .mockResolvedValueOnce({
        transaction_status: "expire",
        transaction_id: "trx_2",
        gross_amount: 75000,
        raw_response: {},
      })
      .mockResolvedValueOnce({
        transaction_status: "pending",
        gross_amount: 90000,
        raw_response: {},
      })
      .mockRejectedValueOnce(new Error("Midtrans timeout"))

    const errSpy = jest.spyOn(console, "error").mockImplementation(() => {})
    const res = await reconcilePendingPayments()
    errSpy.mockRestore()

    expect(res).toEqual({
      checkedAttempts: 4,
      reconciledSettled: 1,
      reconciledTerminated: 1,
      stillPending: 1,
      errorCount: 1,
    })

    expect(mockProcessNotification).toHaveBeenCalledTimes(2)
    expect(mockProcessNotification).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ order_id: "IDP-1-1", transaction_status: "settlement", status_code: "200" })
    )
    expect(mockProcessNotification).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ order_id: "IDP-2-1", transaction_status: "expire", status_code: "407" })
    )
  })
})

describe("Medusa scheduled jobs (reconcile & release-expired)", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test("reconcile-pending-payments job runs every 5 minutes and logs non-empty activity", async () => {
    expect(reconcileJobConfig).toEqual({
      name: "reconcile-pending-payments",
      schedule: "*/5 * * * *",
    })
    mockQuery.mockResolvedValueOnce({
      rows: [{ attempt_id: "pa_1", order_id: "ord_1", display_id: "IDP-1", midtrans_order_id: "IDP-1-1", gross_amount: "50000" }],
    })
    mockGetStatus.mockResolvedValueOnce({
      transaction_status: "settlement",
      gross_amount: 50000,
      raw_response: {},
    })
    const infoSpy = jest.spyOn(console, "info").mockImplementation(() => {})
    await reconcileJob({} as never)
    expect(infoSpy).toHaveBeenCalledWith("[reconcile-pending-payments]", expect.stringContaining('"reconciledSettled":1'))
    infoSpy.mockRestore()
  })

  test("release-expired-orders job runs every 2 minutes and invokes releaseExpiredOrders", async () => {
    expect(releaseJobConfig).toEqual({
      name: "release-expired-orders",
      schedule: "*/2 * * * *",
    })
    mockReleaseExpiredOrders.mockResolvedValueOnce({
      checkedAttempts: 2,
      settledCount: 1,
      releasedCount: 1,
      errorCount: 0,
    })
    const infoSpy = jest.spyOn(console, "info").mockImplementation(() => {})
    await releaseExpiredJob({} as never)
    expect(mockReleaseExpiredOrders).toHaveBeenCalledWith({ limit: 50 })
    expect(infoSpy).toHaveBeenCalledWith("[release-expired-orders]", expect.stringContaining('"releasedCount":1'))
    infoSpy.mockRestore()
  })
})
