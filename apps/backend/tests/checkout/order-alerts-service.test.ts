const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({ query: mockQuery }),
}))

import {
  listOrderAlerts,
  normalizeAlertsSince,
  ORDER_ALERTS_MAX_LOOKBACK_MS,
} from "../../src/lib/checkout/order-alerts-service"

const SERVER_TIME = new Date("2026-12-16T02:00:10.000Z")

beforeEach(() => mockQuery.mockReset())

describe("normalizeAlertsSince", () => {
  it("returns null for a missing or invalid cursor", () => {
    expect(normalizeAlertsSince(undefined)).toBeNull()
    expect(normalizeAlertsSince("bukan-tanggal")).toBeNull()
  })

  it("never looks back further than the max window", () => {
    const now = Date.parse("2026-12-16T02:00:00.000Z")
    const since = normalizeAlertsSince("2026-12-01T00:00:00.000Z", now)
    expect(since?.getTime()).toBe(now - ORDER_ALERTS_MAX_LOOKBACK_MS)
  })
})

describe("listOrderAlerts", () => {
  it("returns only the server clock on the bootstrap call", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ server_time: SERVER_TIME }] })
    const res = await listOrderAlerts({ since: null, kinds: ["new_order", "paid"] })
    expect(res).toEqual({ server_time: SERVER_TIME.toISOString(), alerts: [] })
  })

  it("emits new and paid alerts after the cursor, without customer data", async () => {
    const since = new Date("2026-12-16T01:58:00.000Z")
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          order_id: "order_1",
          display_id: "INV-1",
          created_at: new Date("2026-12-16T01:59:00.000Z"),
          paid_at: new Date("2026-12-16T02:00:00.000Z"),
          amount: "250000",
          server_time: SERVER_TIME,
        },
        {
          order_id: "order_0",
          display_id: "INV-0",
          created_at: new Date("2026-12-16T01:00:00.000Z"),
          paid_at: new Date("2026-12-16T01:59:30.000Z"),
          amount: null,
          server_time: SERVER_TIME,
        },
      ],
    })

    const res = await listOrderAlerts({ since, kinds: ["new_order", "paid"] })
    expect(mockQuery.mock.calls[0][1]).toEqual([since, 20])
    expect(res.server_time).toBe(SERVER_TIME.toISOString())
    expect(res.alerts.map((a) => a.key)).toEqual(["order_1:paid", "order_1:new_order", "order_0:paid"])
    expect(res.alerts[0]).toEqual({
      key: "order_1:paid",
      kind: "paid",
      order_id: "order_1",
      display_id: "INV-1",
      amount: 250000,
      occurred_at: "2026-12-16T02:00:00.000Z",
    })
  })

  it("gives shipping-only staff just the paid alerts", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          order_id: "order_2",
          display_id: "INV-2",
          created_at: new Date("2026-12-16T01:59:00.000Z"),
          paid_at: null,
          amount: "1000",
          server_time: SERVER_TIME,
        },
      ],
    })
    const res = await listOrderAlerts({
      since: new Date("2026-12-16T01:58:00.000Z"),
      kinds: ["paid"],
    })
    expect(res.alerts).toEqual([])
  })

  it("falls back to a clock query when nothing matched", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ server_time: SERVER_TIME }] })
    const res = await listOrderAlerts({ since: new Date(), kinds: ["paid"] })
    expect(res).toEqual({ server_time: SERVER_TIME.toISOString(), alerts: [] })
  })
})
