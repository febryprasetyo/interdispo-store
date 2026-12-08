const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
  }),
}))

const mockCharge = jest.fn()
const mockCancel = jest.fn()
const mockGetStatus = jest.fn()
const mockProcessNotification = jest.fn()
let mockMode: "mock" | "live" = "mock"

jest.mock("../../src/lib/providers/midtrans", () => {
  const actual = jest.requireActual("../../src/lib/providers/midtrans")
  return {
    ...actual,
    getPaymentMode: () => mockMode,
    getPaymentGatewayProvider: () => ({
      mode: mockMode,
      charge: (...args: unknown[]) => mockCharge(...args),
      cancel: (...args: unknown[]) => mockCancel(...args),
      getStatus: (...args: unknown[]) => mockGetStatus(...args),
    }),
    processMidtransNotification: (...args: unknown[]) => mockProcessNotification(...args),
  }
})

jest.mock("../../src/lib/cms/unification-store", () => ({
  getPaymentSettingsConfig: jest.fn(async () => ({
    enabled: true,
    qrisExpiryMinutes: 15,
    ewalletExpiryMinutes: 15,
    vaExpiryMinutes: 120,
    vaPromoExpiryMinutes: 30,
    promoMode: false,
    autoCancelOnExpiry: true,
    channels: [
      { id: "qris", label: "QRIS", enabled: true, sortOrder: 1 },
      { id: "va_bca", label: "BCA VA", enabled: true, sortOrder: 2 },
      { id: "cc", label: "Kartu Kredit", enabled: false, sortOrder: 3 },
    ],
  })),
}))

jest.mock("../../src/lib/payments/charge-lease", () => ({
  withChargeLease: async (_id: string, fn: () => Promise<unknown>) => fn(),
}))

import {
  GuestOrderError,
  chargeGuestOrder,
  getGuestOrderPayload,
  hashGuestToken,
  simulateGuestOrderPayment,
} from "../../src/lib/payments"

const TOKEN = "secret-guest-token"
const TOKEN_HASH = hashGuestToken(TOKEN)

function orderMetaRow(overrides: Record<string, unknown> = {}) {
  return {
    order_id: "ord_1",
    display_id: "IDP-20261208-0001",
    guest_token_hash: TOKEN_HASH,
    customer_contact: "081234567890",
    payment_status: "awaiting_method",
    payment_mode: "mock",
    shipping_mode: "mock",
    meta_expires_at: "2026-12-08T12:00:00.000Z",
    order_created_at: "2026-12-08T10:00:00.000Z",
    order_status: "pending",
    customer_id: "cus_1",
    email: "buyer@example.com",
    shipping_address_id: "oaddr_1",
    order_metadata: { subtotal: 100000, shipping_fee: 10000, gross_amount: 110000 },
    ...overrides,
  }
}

describe("guest-order-service (detail, charge, simulate)", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockMode = "mock"
  })

  test("getGuestOrderPayload enforces 404/403 and returns items, totals, and active attempt", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] })
    await expect(getGuestOrderPayload("IDP-404", TOKEN, undefined)).rejects.toMatchObject({
      status: 404,
      code: "ORDER_NOT_FOUND",
    } satisfies Partial<GuestOrderError>)

    mockQuery.mockResolvedValueOnce({ rows: [orderMetaRow()] })
    await expect(getGuestOrderPayload("IDP-20261208-0001", "wrong", undefined)).rejects.toMatchObject({
      status: 403,
      code: "GUEST_TOKEN_INVALID",
    })

    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FROM interdispo_order_meta m")) {
        return { rows: [orderMetaRow({ payment_status: "pending" })] }
      }
      if (sql.includes("FROM order_item oi")) {
        return {
          rows: [
            {
              id: "oli_1",
              title: "Masker Medis",
              variant_title: "Box 50",
              variant_sku: "MSK-50",
              quantity: "2",
              unit_price: "50000",
              thumbnail: null,
            },
          ],
        }
      }
      if (sql.includes("FROM order_summary")) {
        return { rows: [{ totals: { item_subtotal: 100000, shipping_subtotal: 10000, total: 110000 } }] }
      }
      if (sql.includes("FROM order_address")) {
        return {
          rows: [
            {
              first_name: "Budi",
              last_name: "Utomo",
              address_1: "Jl. Sehat",
              city: "Jakarta",
              province: "DKI",
              postal_code: "13920",
              phone: "08123",
            },
          ],
        }
      }
      if (sql.includes("FROM interdispo_shipments")) return { rows: [] }
      if (sql.includes("FROM interdispo_payment_attempts")) {
        return {
          rows: [
            {
              id: "pa_1",
              order_id: "ord_1",
              display_id: "IDP-20261208-0001",
              attempt_no: 1,
              midtrans_order_id: "IDP-20261208-0001-1",
              channel: "qris",
              provider_mode: "mock",
              transaction_id: "trx_1",
              payment_type: "qris",
              transaction_status: "pending",
              gross_amount: "110000",
              instructions: { channel: "qris", qr_string: "000201", expires_at: "2026-12-08T12:00:00.000Z" },
              raw_response: null,
              expires_at: "2026-12-08T12:00:00.000Z",
              settled_at: null,
              created_at: "2026-12-08T10:01:00.000Z",
              updated_at: "2026-12-08T10:01:00.000Z",
            },
          ],
        }
      }
      return { rows: [] }
    })

    const detail = await getGuestOrderPayload("IDP-20261208-0001", undefined, "cus_1")
    expect(detail.gross_amount).toBe(110000)
    expect(detail.customer_name).toBe("Budi Utomo")
    expect(detail.active_attempt?.midtrans_order_id).toBe("IDP-20261208-0001-1")
  })

  test("chargeGuestOrder rejects disabled channel, canceled order, and paid order; charges enabled channel", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [orderMetaRow({ order_status: "canceled" })] })
    await expect(chargeGuestOrder({ displayId: "IDP-1", token: TOKEN, channel: "qris" })).rejects.toMatchObject({
      status: 409,
      code: "ORDER_CANCELED",
    })

    mockQuery.mockResolvedValueOnce({ rows: [orderMetaRow({ payment_status: "settlement" })] })
    await expect(chargeGuestOrder({ displayId: "IDP-1", token: TOKEN, channel: "qris" })).rejects.toMatchObject({
      status: 409,
      code: "ORDER_ALREADY_PAID",
    })

    mockQuery.mockResolvedValueOnce({ rows: [orderMetaRow()] })
    await expect(chargeGuestOrder({ displayId: "IDP-1", token: TOKEN, channel: "cc" })).rejects.toMatchObject({
      status: 400,
      code: "CHANNEL_DISABLED",
    })

    mockQuery
      .mockResolvedValueOnce({ rows: [orderMetaRow()] }) // loadAuthorizedOrder
      .mockResolvedValueOnce({ rows: [{ id: "oli_1", title: "Kasa", variant_sku: "KASA", quantity: "1", unit_price: "50000" }] })
      .mockResolvedValueOnce({ rows: [{ totals: { total: 60000 } }] })
      .mockResolvedValueOnce({ rows: [] }) // order_address
      .mockResolvedValueOnce({ rows: [] }) // shipment
      .mockResolvedValueOnce({ rows: [{ max_no: 1 }] }) // attempt_no
      .mockResolvedValueOnce({ rows: [] }) // cancelPendingAttemptsAtGateway: none
      .mockResolvedValueOnce({
        rows: [
          {
            id: "pa_2",
            order_id: "ord_1",
            display_id: "IDP-20261208-0001",
            attempt_no: 2,
            midtrans_order_id: "IDP-20261208-0001-2",
            channel: "va_bca",
            provider_mode: "mock",
            transaction_id: "trx_2",
            payment_type: "bank_transfer",
            transaction_status: "pending",
            gross_amount: "60000",
            instructions: { channel: "va_bca", va_number: "70001123" },
            raw_response: {},
            expires_at: "2026-12-08T14:00:00.000Z",
            settled_at: null,
            created_at: "2026-12-08T10:05:00.000Z",
            updated_at: "2026-12-08T10:05:00.000Z",
          },
        ],
      }) // INSERT attempt
      .mockResolvedValueOnce({ rows: [] }) // UPDATE order_meta

    mockCharge.mockResolvedValueOnce({
      transaction_id: "trx_2",
      payment_type: "bank_transfer",
      instruction: { channel: "va_bca", va_number: "70001123" },
      raw_response: {},
      expires_at: "2026-12-08T14:00:00.000Z",
    })

    const charged = await chargeGuestOrder({ displayId: "IDP-20261208-0001", token: TOKEN, channel: "va_bca" })
    expect(charged.attempt.attempt_no).toBe(2)
    expect(charged.attempt.midtrans_order_id).toBe("IDP-20261208-0001-2")
  })

  test("simulateGuestOrderPayment rejects when no active pending attempt exists and processes settlement", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [orderMetaRow()] })
      .mockResolvedValueOnce({ rows: [] })
    await expect(
      simulateGuestOrderPayment({ displayId: "IDP-1", action: "settlement", token: TOKEN })
    ).rejects.toMatchObject({ status: 400, code: "NO_PAYMENT_ATTEMPT" })

    mockQuery
      .mockResolvedValueOnce({ rows: [orderMetaRow()] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "pa_1",
            order_id: "ord_1",
            display_id: "IDP-20261208-0001",
            attempt_no: 1,
            midtrans_order_id: "IDP-20261208-0001-1",
            channel: "qris",
            provider_mode: "mock",
            transaction_id: "trx_1",
            payment_type: "qris",
            transaction_status: "pending",
            gross_amount: "110000",
            instructions: { channel: "qris" },
            raw_response: {},
            expires_at: "2026-12-08T12:00:00.000Z",
            settled_at: null,
            created_at: "2026-12-08T10:00:00.000Z",
            updated_at: "2026-12-08T10:00:00.000Z",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "pa_1",
            order_id: "ord_1",
            display_id: "IDP-20261208-0001",
            attempt_no: 1,
            midtrans_order_id: "IDP-20261208-0001-1",
            channel: "qris",
            provider_mode: "mock",
            transaction_id: "trx_1",
            payment_type: "qris",
            transaction_status: "settlement",
            gross_amount: "110000",
            instructions: { channel: "qris" },
            raw_response: {},
            expires_at: "2026-12-08T12:00:00.000Z",
            settled_at: "2026-12-08T10:02:00.000Z",
            created_at: "2026-12-08T10:00:00.000Z",
            updated_at: "2026-12-08T10:02:00.000Z",
          },
        ],
      })

    mockProcessNotification.mockResolvedValueOnce({ ok: true, status: "settlement" })
    const sim = await simulateGuestOrderPayment({ displayId: "IDP-1", action: "settlement", token: TOKEN })
    expect(sim).toMatchObject({ ok: true, status: "settlement" })
  })
})
