const mockQuery = jest.fn()
const mockRelease = jest.fn()
const mockClientQuery = jest.fn()
const mockConnect = jest.fn(async () => ({
  query: mockClientQuery,
  release: mockRelease,
}))

jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
    connect: mockConnect,
  }),
}))

jest.mock("../../src/lib/cms/sections-store", () => ({
  ensureCmsSeeded: jest.fn(async () => {}),
}))

import { DEFAULT_PAYMENT_SETTINGS } from "../../src/lib/cms/unification-defaults"
import {
  buildStorePaymentBadges,
  validatePaymentSettingsPayload,
} from "../../src/lib/payments/payment-settings-store"
import { mapMidtransStatus, processMidtransNotification } from "../../src/lib/providers/midtrans"
import { POST as simulatePaymentPost } from "../../src/api/store/interdispo/guest-orders/[display_id]/simulate-payment/route"

describe("simulate-payment live hard-guard", () => {
  const prevMode = process.env.MIDTRANS_PROVIDER_MODE
  const prevKey = process.env.MIDTRANS_SERVER_KEY

  afterEach(() => {
    process.env.MIDTRANS_PROVIDER_MODE = prevMode
    process.env.MIDTRANS_SERVER_KEY = prevKey
  })

  test("returns 403 Forbidden when MIDTRANS_PROVIDER_MODE=live with valid server key", async () => {
    process.env.MIDTRANS_PROVIDER_MODE = "live"
    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-live-test"

    const json = jest.fn()
    const status = jest.fn(() => ({ json }))
    await simulatePaymentPost(
      { params: { display_id: "IDP-20261201-0001" }, body: { action: "settlement" }, headers: {}, query: {} } as never,
      { status, json } as never
    )

    expect(status).toHaveBeenCalledWith(403)
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ code: "SIMULATOR_DISABLED_IN_LIVE" })
    )
  })
})

describe("idempotent Midtrans webhook processor", () => {
  beforeEach(() => {
    mockQuery.mockReset()
    mockClientQuery.mockReset()
    mockRelease.mockReset()
  })

  test("mapMidtransStatus maps capture/fraud_status & settlement correctly", () => {
    expect(mapMidtransStatus("settlement")).toBe("settlement")
    expect(mapMidtransStatus("capture", "accept")).toBe("settlement")
    expect(mapMidtransStatus("capture", "challenge")).toBe("pending")
    expect(mapMidtransStatus("capture", "deny")).toBe("deny")
    expect(mapMidtransStatus("expire")).toBe("expire")
  })

  test("skips duplicate settlement notifications idempotently", async () => {
    // getPaymentSettingsConfig reads interdispo_cms_sections
    mockQuery.mockResolvedValue({ rows: [{ payload: DEFAULT_PAYMENT_SETTINGS }] })
    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({
        rows: [
          {
            id: "pa_1",
            order_id: "ord_1",
            display_id: "IDP-20261201-0001",
            midtrans_order_id: "IDP-20261201-0001-1",
            transaction_status: "settlement",
            instructions: { channel: "qris", expires_at: "2026-12-01T12:00:00.000Z" },
            settled_at: "2026-12-01T10:00:00.000Z",
          },
        ],
      }) // SELECT ... FOR UPDATE
      .mockResolvedValueOnce({ rows: [] }) // COMMIT

    const res = await processMidtransNotification({
      order_id: "IDP-20261201-0001-1",
      status_code: "200",
      gross_amount: "150000.00",
      transaction_status: "settlement",
    })

    expect(res.ok).toBe(true)
    expect(res.idempotent).toBe(true)
    expect(res.status).toBe("settlement")
    expect(mockClientQuery).toHaveBeenCalledTimes(3)
    expect(mockRelease).toHaveBeenCalledTimes(1)
  })

  test.each(["expire", "cancel", "deny"])(
    "ignores a stray '%s' notification for a paid attempt (never cancels a paid order)",
    async (incoming) => {
      mockQuery.mockResolvedValue({ rows: [{ payload: DEFAULT_PAYMENT_SETTINGS }] })
      mockClientQuery
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              id: "pa_paid",
              order_id: "ord_3",
              display_id: "IDP-20261201-0003",
              midtrans_order_id: "IDP-20261201-0003-1",
              transaction_status: "settlement",
              instructions: { channel: "va_bca", expires_at: "2026-12-01T12:00:00.000Z" },
              settled_at: "2026-12-01T10:00:00.000Z",
            },
          ],
        }) // SELECT ... FOR UPDATE
        .mockResolvedValueOnce({ rows: [] }) // COMMIT
      const warn = jest.spyOn(console, "warn").mockImplementation(() => {})

      const res = await processMidtransNotification({
        order_id: "IDP-20261201-0003-1",
        status_code: "202",
        gross_amount: "150000.00",
        transaction_status: incoming,
      })

      expect(res).toMatchObject({ ok: true, idempotent: true, status: "settlement" })
      const sqls = mockClientQuery.mock.calls.map(([sql]) => String(sql))
      expect(sqls).toHaveLength(3)
      expect(sqls.some((q) => q.includes('UPDATE "order"') || q.includes("reservation_item"))).toBe(false)
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(`settlement -> ${incoming}`))
      warn.mockRestore()
    }
  )

  test.each(["cancel", "settlement", "expire"])(
    "ignores a late 'pending' notification for an attempt already in '%s' (no resurrection)",
    async (currentStatus) => {
      mockQuery.mockResolvedValue({ rows: [{ payload: DEFAULT_PAYMENT_SETTINGS }] })
      mockClientQuery
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              id: "pa_old",
              order_id: "ord_2",
              display_id: "IDP-20261201-0002",
              midtrans_order_id: "IDP-20261201-0002-1",
              transaction_status: currentStatus,
              instructions: { channel: "va_bca", expires_at: "2026-12-01T12:00:00.000Z" },
              settled_at: currentStatus === "settlement" ? "2026-12-01T10:00:00.000Z" : null,
            },
          ],
        }) // SELECT ... FOR UPDATE
        .mockResolvedValueOnce({ rows: [] }) // COMMIT

      const res = await processMidtransNotification({
        order_id: "IDP-20261201-0002-1",
        status_code: "201",
        gross_amount: "150000.00",
        transaction_status: "pending",
      })

      expect(res.ok).toBe(true)
      expect(res.idempotent).toBe(true)
      expect(res.status).toBe(currentStatus)
      // BEGIN, SELECT FOR UPDATE, COMMIT only: no UPDATE back to 'pending'
      expect(mockClientQuery).toHaveBeenCalledTimes(3)
      expect(
        mockClientQuery.mock.calls.some(([sql]) => String(sql).includes("UPDATE interdispo_payment_attempts"))
      ).toBe(false)
    }
  )

  test("flags late settlement on a canceled/expired order for manual refund without deducting stock or emailing", async () => {
    mockQuery.mockResolvedValue({ rows: [{ payload: DEFAULT_PAYMENT_SETTINGS }] })
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FROM interdispo_payment_attempts")) {
        return {
          rows: [
            {
              id: "pa_late",
              order_id: "ord_late",
              display_id: "IDP-20261208-LATE",
              midtrans_order_id: "IDP-20261208-LATE-1",
              transaction_status: "expire",
              instructions: { channel: "va_bca", expires_at: "2026-12-08T01:00:00.000Z" },
              settled_at: null,
            },
          ],
        }
      }
      if (sql.includes("FROM interdispo_order_meta")) {
        return { rows: [{ payment_status: "expire", order_status: "canceled" }] }
      }
      return { rows: [] }
    })

    const errSpy = jest.spyOn(console, "error").mockImplementation(() => {})
    const res = await processMidtransNotification({
      order_id: "IDP-20261208-LATE-1",
      status_code: "200",
      gross_amount: "125000",
      transaction_status: "settlement",
      transaction_id: "trx_late_1",
    })
    errSpy.mockRestore()

    expect(res).toMatchObject({ ok: true, idempotent: false, status: "settlement" })
    const sqlCalls = mockClientQuery.mock.calls.map(([s, p]) => ({ sql: String(s), params: p }))
    expect(sqlCalls.some((c) => c.sql.includes("inventory_level"))).toBe(false)
    const orderUpdate = sqlCalls.find((c) => c.sql.includes('UPDATE "order"'))
    expect(orderUpdate?.params?.[1]).toContain('"late_settlement_needs_refund":true')
  })

  test("normal settlement commits reservations and updates order metadata", async () => {
    mockQuery.mockResolvedValue({ rows: [{ payload: DEFAULT_PAYMENT_SETTINGS }] })
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FROM interdispo_payment_attempts")) {
        return {
          rows: [
            {
              id: "pa_ok",
              order_id: "ord_ok",
              display_id: "IDP-20261208-PAID",
              midtrans_order_id: "IDP-20261208-PAID-1",
              transaction_status: "pending",
              instructions: { channel: "qris", expires_at: "2026-12-08T12:00:00.000Z" },
              settled_at: null,
            },
          ],
        }
      }
      if (sql.includes("FROM interdispo_order_meta")) {
        return { rows: [{ payment_status: "pending", order_status: "pending" }] }
      }
      if (sql.includes("FROM order_item oi")) {
        return { rows: [{ line_item_id: "oli_1", product_id: "prod_1", quantity: "2" }] }
      }
      if (sql.includes("FROM reservation_item")) {
        return {
          rows: [{ id: "res_1", inventory_item_id: "inv_1", location_id: "loc_1", quantity: "2" }],
        }
      }
      return { rows: [] }
    })

    const res = await processMidtransNotification({
      order_id: "IDP-20261208-PAID-1",
      status_code: "200",
      gross_amount: "90000",
      transaction_status: "settlement",
      transaction_id: "trx_ok_1",
    })

    expect(res).toMatchObject({ ok: true, idempotent: false, status: "settlement" })
    const sqls = mockClientQuery.mock.calls.map(([s]) => String(s))
    expect(sqls.some((s) => s.includes("UPDATE inventory_level"))).toBe(true)
    expect(sqls.some((s) => s.includes("UPDATE reservation_item SET deleted_at"))).toBe(true)
  })
})

describe("payment settings validation & store_config badge sync", () => {
  test("accepts both root and wrapped { settings } payloads and builds sorted active badges", () => {
    const res1 = validatePaymentSettingsPayload(DEFAULT_PAYMENT_SETTINGS)
    const res2 = validatePaymentSettingsPayload({ settings: DEFAULT_PAYMENT_SETTINGS })
    expect(res1.success).toBe(true)
    expect(res2.success).toBe(true)

    const badges = buildStorePaymentBadges(DEFAULT_PAYMENT_SETTINGS.channels)
    expect(badges.length).toBe(DEFAULT_PAYMENT_SETTINGS.channels.filter((c) => c.enabled).length)
    expect(badges[0].code).toBe("qris")
    expect(badges[0].sort_order).toBe(1)
  })
})
