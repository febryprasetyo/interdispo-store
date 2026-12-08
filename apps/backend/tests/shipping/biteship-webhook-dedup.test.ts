const mockClientQuery = jest.fn()
const mockRelease = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({ connect: async () => ({ query: mockClientQuery, release: mockRelease }) }),
}))
const mockEnqueueDispatched = jest.fn(async () => ({ enqueued: true }))
jest.mock("../../src/lib/notifications/email-outbox-service", () => ({
  enqueueOrderShipmentDispatchedEmail: (...args: unknown[]) => mockEnqueueDispatched(...(args as [])),
}))
const mockSyncFulfillment = jest.fn()
jest.mock("../../src/lib/checkout/medusa-order-sync", () => ({
  syncMedusaOrderFulfillment: (...args: unknown[]) => mockSyncFulfillment(...args),
}))

import {
  isAllowedShippingTransition,
  normalizeBiteshipStatus,
  processBiteshipWebhook,
} from "../../src/lib/providers/biteship"

function shipmentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "shp_1",
    order_id: "ord_1",
    display_id: "IDP-20261208-0001",
    provider_mode: "mock",
    biteship_order_id: "bit_1",
    waybill_id: "JNE123",
    courier_code: "jne",
    courier_service_code: "reg",
    courier_name: "JNE",
    service_name: "REG",
    shipping_fee: "10000",
    insurance_fee: "0",
    status: "picked",
    area_id: "area_1",
    destination_snapshot: {},
    tracking_history: [
      { status: "picked", note: "Paket telah diserahkan ke kurir dan sedang diproses.", updated_at: "2026-12-08T01:00:00Z" },
    ],
    delivered_at: null,
    created_at: "2026-12-08T00:00:00Z",
    updated_at: "2026-12-08T01:00:00Z",
    ...overrides,
  }
}

describe("normalizeBiteshipStatus", () => {
  test.each([
    ["PICKED", "picked"],
    [" delivered ", "delivered"],
    ["canceled", "cancelled"],
    ["cancelled", "cancelled"],
    ["dropping_off", "dropping_off"],
    ["something_new", "confirmed"],
  ])("%s -> %s", (raw, expected) => {
    expect(normalizeBiteshipStatus(raw)).toBe(expected)
  })
})

describe("processBiteshipWebhook — duplicate deliveries (FR-03, AC-3)", () => {
  beforeEach(() => jest.clearAllMocks())

  test("a repeated 'picked' webhook is acknowledged without updates or a 2nd email", async () => {
    mockClientQuery.mockImplementation(async (sql: string) =>
      String(sql).includes("FROM interdispo_shipments") ? { rows: [shipmentRow()] } : { rows: [] }
    )

    const res = await processBiteshipWebhook({ order_id: "bit_1", status: "picked" })

    expect(res).toMatchObject({ ok: true, idempotent: true, status: "picked" })
    const sqls = mockClientQuery.mock.calls.map(([sql]) => String(sql))
    expect(sqls.some((q) => /^\s*UPDATE/.test(q))).toBe(false)
    expect(mockEnqueueDispatched).not.toHaveBeenCalled()
    expect(mockSyncFulfillment).not.toHaveBeenCalled()
    expect(mockRelease).toHaveBeenCalledTimes(1)
  })

  test("a new status is applied once and appended to tracking history", async () => {
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM interdispo_shipments")) return { rows: [shipmentRow()] }
      if (String(sql).includes("UPDATE interdispo_shipments")) {
        return { rows: [shipmentRow({ status: "dropping_off" })] }
      }
      return { rows: [] }
    })

    const res = await processBiteshipWebhook({ order_id: "bit_1", status: "dropping_off" })

    expect(res).toMatchObject({ ok: true, idempotent: false })
    const update = mockClientQuery.mock.calls.find(([sql]) => String(sql).includes("UPDATE interdispo_shipments"))
    const history = JSON.parse(update![1][3] as string) as Array<{ status: string }>
    expect(history.map((h) => h.status)).toEqual(["picked", "dropping_off"])
    expect(mockEnqueueDispatched).toHaveBeenCalledTimes(1)
  })

  test("unknown shipment returns notFound without writing", async () => {
    mockClientQuery.mockResolvedValue({ rows: [] })
    const res = await processBiteshipWebhook({ order_id: "bit_unknown", status: "picked" })
    expect(res).toMatchObject({ ok: false, notFound: true })
    expect(mockClientQuery.mock.calls.some(([sql]) => /^\s*UPDATE/.test(String(sql)))).toBe(false)
  })

  test("missing identifiers are rejected before touching the database", async () => {
    const res = await processBiteshipWebhook({ status: "picked" } as never)
    expect(res).toMatchObject({ ok: false, notFound: true })
    expect(mockClientQuery).not.toHaveBeenCalled()
  })

  test("ignores a late regressive 'picked' webhook after shipment is 'delivered'", async () => {
    mockClientQuery.mockImplementation(async (sql: string) =>
      String(sql).includes("FROM interdispo_shipments")
        ? { rows: [shipmentRow({ status: "delivered", delivered_at: "2026-12-08T05:00:00Z" })] }
        : { rows: [] }
    )
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {})

    const res = await processBiteshipWebhook({ order_id: "bit_1", status: "picked" })
    warn.mockRestore()

    expect(res).toMatchObject({ ok: true, idempotent: true, status: "delivered" })
    const sqls = mockClientQuery.mock.calls.map(([sql]) => String(sql))
    expect(sqls.some((q) => /^\s*UPDATE/.test(q))).toBe(false)
    expect(mockEnqueueDispatched).not.toHaveBeenCalled()
    expect(mockSyncFulfillment).not.toHaveBeenCalled()
  })

  test("allows 'delivered' -> 'returned' transition for courier return", async () => {
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM interdispo_shipments")) {
        return { rows: [shipmentRow({ status: "delivered", delivered_at: "2026-12-08T05:00:00Z" })] }
      }
      if (String(sql).includes("UPDATE interdispo_shipments")) {
        return { rows: [shipmentRow({ status: "returned" })] }
      }
      return { rows: [] }
    })

    const res = await processBiteshipWebhook({ order_id: "bit_1", status: "returned" })
    expect(res).toMatchObject({ ok: true, idempotent: false, status: "returned" })
  })
})

describe("isAllowedShippingTransition (monotonic state machine)", () => {
  test.each([
    ["confirmed", "allocated", true],
    ["allocated", "picked", true],
    ["picked", "dropping_off", true],
    ["dropping_off", "delivered", true],
    ["delivered", "picked", false],
    ["delivered", "dropping_off", false],
    ["picked", "allocated", false],
    ["delivered", "returned", true],
    ["delivered", "cancelled", false],
    ["returned", "delivered", false],
    ["cancelled", "picked", false],
  ] as const)("%s -> %s = %s", (current, next, expected) => {
    expect(isAllowedShippingTransition(current, next)).toBe(expected)
  })
})
