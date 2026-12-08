import type { PoolClient } from "pg"

const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
  }),
}))

import { persistCheckoutOrder } from "../../src/lib/checkout/order-persistence"
import {
  CheckoutError,
  getAdminInterdispoOrderById,
  listAdminInterdispoOrders,
} from "../../src/lib/checkout"

function makeFakeClient(customHandler?: (sql: string, params: unknown[]) => { rows: unknown[] }) {
  const calls: Array<{ sql: string; params: unknown[] }> = []
  const client = {
    query: jest.fn(async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params })
      if (customHandler) {
        const res = customHandler(sql, params)
        if (res) return res
      }
      if (sql.includes("FROM region")) return { rows: [{ id: "reg_id" }] }
      if (sql.includes("FROM sales_channel")) return { rows: [{ id: "sc_1" }] }
      if (sql.includes("FROM interdispo_order_meta")) return { rows: [] }
      if (sql.includes("FROM customer")) return { rows: [{ id: "cus_existing" }] }
      return { rows: [] }
    }),
  } as unknown as PoolClient
  return { client, calls }
}

describe("persistCheckoutOrder (checkout/order-persistence)", () => {
  test("inserts order, line items, stock reservation, shipping, summary, promo usage, and order meta", async () => {
    const { client, calls } = makeFakeClient()

    const result = await persistCheckoutOrder(client, {
      input: {
        items: [{ variantId: "var_1", quantity: 2 }],
        customer: { name: "Budi Santoso", phone: "08123456789", email: "budi@example.com" },
        shipping: {
          areaId: "area_jkt_cakung",
          streetAddress: "Jl. Rawagelam No. 1",
          postalCode: "13920",
          courierCode: "jne",
          courierServiceCode: "reg",
          insuranceEnabled: true,
        },
        promoCode: "HEMAT10",
        acceptedTerms: true,
        idempotencyKey: "idem_persist_1",
        clientIp: "203.0.113.7",
      },
      resolvedItems: [
        {
          item: { variantId: "var_1", quantity: 2 },
          unitPrice: 50000,
          variant: {
            variant_id: "var_1",
            product_id: "prod_1",
            product_title: "Masker Medis",
            variant_title: "Box 50",
            sku: "MSK-50",
            thumbnail: null,
            weight: 250,
            manage_inventory: true,
            allow_backorder: false,
            unit_price: 50000,
            inventory_item_id: "inv_1",
            location_id: "loc_1",
            stocked_quantity: 20,
            reserved_quantity: 0,
          },
        },
      ],
      matchedRate: {
        courier_code: "jne",
        courier_name: "JNE",
        courier_service_code: "reg",
        courier_service_name: "Reguler",
        service_name: "JNE Reguler",
        price: 12000,
        insurance_fee: 2000,
        duration: "1-2 hari",
      } as never,
      area: { city: "Jakarta Timur", district: "Cakung", province: "DKI Jakarta" },
      subtotal: 100000,
      discountAmount: 10000,
      shippingFee: 12000,
      insuranceFee: 2000,
      grossAmount: 104000,
      appliedPromoId: "promo_1",
      appliedPromoCode: "HEMAT10",
      paymentMode: "mock",
      shippingMode: "mock",
    })

    expect(result.displayId).toMatch(/^IDP-\d{8}-[0-9A-F]{4}$/)
    expect(result.guestToken).toHaveLength(48)

    const sqls = calls.map((c) => c.sql)
    expect(sqls.some((s) => s.includes('INSERT INTO "order"'))).toBe(true)
    expect(sqls.some((s) => s.includes("INSERT INTO order_line_item"))).toBe(true)
    expect(sqls.some((s) => s.includes("UPDATE inventory_level"))).toBe(true)
    expect(sqls.some((s) => s.includes("INSERT INTO reservation_item"))).toBe(true)
    expect(sqls.some((s) => s.includes("UPDATE promotion SET used"))).toBe(true)
    expect(sqls.some((s) => s.includes("INSERT INTO interdispo_order_meta"))).toBe(true)

    const orderInsert = calls.find((c) => c.sql.includes('INSERT INTO "order"'))
    expect(String(orderInsert?.params[6])).toContain('"client_ip":"203.0.113.7"')
  })

  test("creates new guest customer record when no matching email exists", async () => {
    const { client, calls } = makeFakeClient((sql) => {
      if (sql.includes("FROM customer")) return { rows: [] }
      if (sql.includes("INSERT INTO customer")) return { rows: [{ id: "cus_new" }] }
      return undefined as never
    })

    await persistCheckoutOrder(client, {
      input: {
        items: [{ variantId: "var_1", quantity: 1 }],
        customer: { name: "Ani", phone: "08111", email: "ani@example.com" },
        shipping: {
          areaId: "area_1",
          streetAddress: "Jl. Test",
          postalCode: "10110",
          courierCode: "jne",
          courierServiceCode: "reg",
          insuranceEnabled: false,
        },
        acceptedTerms: true,
        idempotencyKey: "idem_new_cus",
      },
      resolvedItems: [
        {
          item: { variantId: "var_1", quantity: 1 },
          unitPrice: 25000,
          variant: {
            variant_id: "var_1",
            product_id: "prod_1",
            product_title: "Kasa",
            variant_title: null,
            sku: "KASA-1",
            thumbnail: null,
            weight: 100,
            manage_inventory: false,
            allow_backorder: true,
            unit_price: 25000,
            inventory_item_id: null,
            location_id: null,
            stocked_quantity: null,
            reserved_quantity: null,
          },
        },
      ],
      matchedRate: {
        courier_code: "jne",
        courier_name: "JNE",
        courier_service_code: "reg",
        service_name: "REG",
        price: 10000,
        insurance_fee: 0,
      } as never,
      area: null,
      subtotal: 25000,
      discountAmount: 0,
      shippingFee: 10000,
      insuranceFee: 0,
      grossAmount: 35000,
      appliedPromoId: null,
      appliedPromoCode: null,
      paymentMode: "mock",
      shippingMode: "mock",
    })

    expect(calls.some((c) => c.sql.includes("INSERT INTO customer"))).toBe(true)
  })
})

describe("Admin orders service (listAdminInterdispoOrders & getAdminInterdispoOrderById)", () => {
  beforeEach(() => jest.clearAllMocks())

  test("computes counts and filters by payment_status and search query", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          order_id: "ord_1",
          display_id: "IDP-PAID-1",
          order_status: "pending",
          customer_email: "paid@example.com",
          order_created_at: "2026-12-08T01:00:00Z",
          order_metadata: { gross_amount: 100000, shipping_status: "awaiting_shipment" },
          meta_payment_status: "settlement",
          addr_first_name: "Klinik",
          addr_last_name: "Utama",
          item_count: 2,
          payment_channel: "qris",
          midtrans_order_id: "IDP-PAID-1-1",
        },
        {
          order_id: "ord_2",
          display_id: "IDP-PEND-2",
          order_status: "pending",
          customer_email: "pend@example.com",
          order_created_at: "2026-12-08T02:00:00Z",
          order_metadata: { gross_amount: 50000 },
          meta_payment_status: "pending",
          addr_first_name: "Apotek",
          addr_last_name: "Sehat",
          item_count: 1,
          shipment_status: "picked",
          waybill_id: "WB-2",
        },
      ],
    })

    const res = await listAdminInterdispoOrders({ payment_status: "awaiting_shipment", q: "klinik" })
    expect(res.counts).toEqual({
      all: 2,
      paid: 1,
      pending: 1,
      awaiting_shipment: 1,
      shipped: 1,
    })
    expect(res.orders.map((o) => o.display_id)).toEqual(["IDP-PAID-1"])
  })

  test("getAdminInterdispoOrderById validates input, throws 404, and maps detail", async () => {
    await expect(getAdminInterdispoOrderById("  ")).rejects.toMatchObject({
      status: 400,
      code: "INVALID_ORDER_ID",
    } satisfies Partial<CheckoutError>)

    mockQuery.mockResolvedValueOnce({ rows: [] })
    await expect(getAdminInterdispoOrderById("IDP-NOPE")).rejects.toMatchObject({
      status: 404,
      code: "ORDER_NOT_FOUND",
    } satisfies Partial<CheckoutError>)

    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          order_id: "ord_9",
          display_id: "IDP-9",
          order_status: "pending",
          customer_email: "d@example.com",
          order_created_at: "2026-12-08T01:00:00Z",
          order_metadata: { subtotal: 90000, discount_amount: 5000, shipping_fee: 10000, insurance_fee: 1000 },
          meta_payment_status: "settlement",
          meta_payment_mode: "mock",
          meta_shipping_mode: "mock",
          addr_address_1: "Jl. Sudirman",
          addr_city: "Jakarta",
          addr_postal_code: "10210",
          item_count: 3,
        },
      ],
    })

    // Points lookups: no earn row yet, 120 points used for Rp12.000.
    mockQuery.mockImplementation(async (sql: string) =>
      sql.includes("points_redeemed")
        ? { rows: [{ points_redeemed: 120, points_discount_amount: "12000" }] }
        : { rows: [] }
    )

    const detail = await getAdminInterdispoOrderById("IDP-9")
    mockQuery.mockReset()
    expect(detail.points).toEqual({ earned: null, redeemed: 120, discountAmount: 12000 })
    expect(detail.display_id).toBe("IDP-9")
    expect(detail.destination_snapshot?.city).toBe("Jakarta")
    expect(detail.subtotal).toBe(90000)
  })
})
