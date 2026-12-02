const mockQuery = jest.fn()
const mockClientQuery = jest.fn()
const mockClientRelease = jest.fn()
const mockConnect = jest.fn(async () => ({
  query: mockClientQuery,
  release: mockClientRelease,
}))

const mockGetStatus = jest.fn()
const mockProcessMidtransNotification = jest.fn()
const mockReleaseReservationsAndCancelOrder = jest.fn()
const mockSyncMedusaOrderPayment = jest.fn()
const mockGetPaymentSettingsConfig = jest.fn()

jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
    connect: mockConnect,
  }),
}))

jest.mock("../../src/lib/cms/unification-store", () => ({
  getPaymentSettingsConfig: (...args: unknown[]) => mockGetPaymentSettingsConfig(...args),
}))

jest.mock("../../src/lib/checkout/medusa-order-sync", () => ({
  syncMedusaOrderPayment: (...args: unknown[]) => mockSyncMedusaOrderPayment(...args),
}))

jest.mock("../../src/lib/providers/midtrans", () => ({
  getPaymentGatewayProvider: () => ({
    getStatus: (...args: unknown[]) => mockGetStatus(...args),
  }),
  mapMidtransStatus: (tx: string, fraud?: string) => {
    const s = tx.toLowerCase()
    if (s === "settlement") return "settlement"
    if (s === "capture") return fraud === "challenge" ? "pending" : "settlement"
    if (s === "expire") return "expire"
    if (s === "cancel") return "cancel"
    if (s === "deny") return "deny"
    return "pending"
  },
  processMidtransNotification: (...args: unknown[]) => mockProcessMidtransNotification(...args),
  releaseReservationsAndCancelOrder: (...args: unknown[]) =>
    mockReleaseReservationsAndCancelOrder(...args),
}))

import { releaseExpiredOrders } from "../../src/lib/checkout/expired-orders-service"

describe("releaseExpiredOrders", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockConnect.mockResolvedValue({
      query: mockClientQuery,
      release: mockClientRelease,
    })
    mockGetPaymentSettingsConfig.mockResolvedValue({ autoCancelOnExpiry: true })
    mockProcessMidtransNotification.mockResolvedValue({ ok: true })
    mockReleaseReservationsAndCancelOrder.mockResolvedValue(undefined)
    mockSyncMedusaOrderPayment.mockResolvedValue(undefined)
  })

  it("recovers expired pending attempt when Midtrans reports settlement", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            attempt_id: "att_1",
            order_id: "ord_1",
            display_id: "IDP-001",
            midtrans_order_id: "IDP-001-A1",
            gross_amount: "150000",
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] })

    mockGetStatus.mockResolvedValueOnce({
      transaction_id: "tx_123",
      order_id: "IDP-001-A1",
      transaction_status: "settlement",
      payment_type: "bank_transfer",
      gross_amount: 150000,
    })

    const result = await releaseExpiredOrders({ limit: 20 })

    expect(mockGetStatus).toHaveBeenCalledWith("IDP-001-A1")
    expect(mockProcessMidtransNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        order_id: "IDP-001-A1",
        transaction_status: "settlement",
        transaction_id: "tx_123",
      })
    )
    expect(result).toEqual({
      checkedAttempts: 1,
      settledCount: 1,
      releasedCount: 0,
      errorCount: 0,
    })
  })

  it("releases expired pending attempt when Midtrans reports expire or remains pending past expiry", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            attempt_id: "att_2",
            order_id: "ord_2",
            display_id: "IDP-002",
            midtrans_order_id: "IDP-002-A1",
            gross_amount: "80000",
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] })

    mockGetStatus.mockResolvedValueOnce({
      transaction_id: null,
      order_id: "IDP-002-A1",
      transaction_status: "pending",
      payment_type: "qris",
      gross_amount: 80000,
    })

    const result = await releaseExpiredOrders()

    expect(mockProcessMidtransNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        order_id: "IDP-002-A1",
        transaction_status: "expire",
      })
    )
    expect(result.releasedCount).toBe(1)
    expect(result.settledCount).toBe(0)
  })

  it("skips attempt and counts error when Midtrans getStatus fails", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            attempt_id: "att_3",
            order_id: "ord_3",
            display_id: "IDP-003",
            midtrans_order_id: "IDP-003-A1",
            gross_amount: "50000",
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] })

    mockGetStatus.mockRejectedValueOnce(new Error("Midtrans timeout"))

    const result = await releaseExpiredOrders()

    expect(mockProcessMidtransNotification).not.toHaveBeenCalled()
    expect(result.errorCount).toBe(1)
    expect(result.releasedCount).toBe(0)
  })

  it("releases awaiting_method orders that expired without payment attempts", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [{ order_id: "ord_4", display_id: "IDP-004" }],
      })

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ order_id: "ord_4" }] })
      .mockResolvedValueOnce({ rows: [] })

    const result = await releaseExpiredOrders()

    expect(mockReleaseReservationsAndCancelOrder).toHaveBeenCalledWith(
      expect.anything(),
      "ord_4",
      "expire"
    )
    expect(mockSyncMedusaOrderPayment).toHaveBeenCalledWith(
      expect.anything(),
      "ord_4",
      "expire",
      0
    )
    expect(mockClientRelease).toHaveBeenCalled()
    expect(result.releasedCount).toBe(1)
  })

  it("skips awaiting_method release when autoCancelOnExpiry is disabled", async () => {
    mockGetPaymentSettingsConfig.mockResolvedValueOnce({ autoCancelOnExpiry: false })
    mockQuery.mockResolvedValueOnce({ rows: [] })

    const result = await releaseExpiredOrders()

    expect(mockReleaseReservationsAndCancelOrder).not.toHaveBeenCalled()
    expect(result.releasedCount).toBe(0)
  })
})
