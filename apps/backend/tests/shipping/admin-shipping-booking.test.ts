const mockQuery = jest.fn()
const mockClientQuery = jest.fn()
const mockRelease = jest.fn()

jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
    connect: async () => ({ query: mockClientQuery, release: mockRelease }),
  }),
}))

const mockCreateShipment = jest.fn()
jest.mock("../../src/lib/providers/biteship", () => {
  const actual = jest.requireActual("../../src/lib/providers/biteship")
  return {
    ...actual,
    getShippingMode: () => "mock",
    getShippingProvider: () => ({
      mode: "mock",
      createShipment: (...args: unknown[]) => mockCreateShipment(...args),
    }),
    resolveWarehouseOrigin: jest.fn(async () => ({
      contactName: "Gudang Pusat Interdispo",
      contactPhone: "087834928999",
      address: "Jl. Rawagelam II No.3",
      postalCode: "13930",
      areaId: "area_jkt_cakung",
      latitude: -6.19,
      longitude: 106.91,
    })),
  }
})

const mockSyncFulfillment = jest.fn()
jest.mock("../../src/lib/checkout/medusa-order-sync", () => ({
  syncMedusaOrderFulfillment: (...args: unknown[]) => mockSyncFulfillment(...args),
}))

const mockEnqueueDispatched = jest.fn(async (_id?: unknown, _payload?: unknown) => ({ enqueued: true }))
jest.mock("../../src/lib/notifications/email-outbox-service", () => ({
  enqueueOrderShipmentDispatchedEmail: (...args: unknown[]) => mockEnqueueDispatched(...args),
}))

import {
  CheckoutError,
  createAdminShipmentForOrder,
  listAdminShipments,
} from "../../src/lib/checkout"
import {
  buildShippingLabelsForOrders,
  markLabelsPrinted,
} from "../../src/lib/checkout/shipping-label-service"

describe("Admin shipping AWB booking & list (A3 Biteship)", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test("rejects AWB booking with 404 when order does not exist", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] })
    await expect(createAdminShipmentForOrder("IDP-MISSING")).rejects.toMatchObject({
      status: 404,
      code: "ORDER_NOT_FOUND",
    } satisfies Partial<CheckoutError>)
  })

  test("rejects AWB booking with 409 SHIPMENT_ALREADY_EXISTS (anti-double-booking)", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [{ order_id: "ord_1", display_id: "IDP-20261208-0001", payment_status: "settlement" }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: "shp_1", waybill_id: "JNE-EXIST-1" }],
      })

    await expect(createAdminShipmentForOrder("ord_1")).rejects.toMatchObject({
      status: 409,
      code: "SHIPMENT_ALREADY_EXISTS",
    } satisfies Partial<CheckoutError>)
    expect(mockCreateShipment).not.toHaveBeenCalled()
  })

  test("creates AWB shipment, updates order metadata, syncs fulfillment, and enqueues email in mock mode", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            order_id: "ord_2",
            display_id: "IDP-20261208-0002",
            payment_status: "settlement",
            metadata: {
              courier_code: "jne",
              courier_service_code: "reg",
              courier_name: "JNE",
              service_name: "Reguler",
              shipping_fee: 15000,
              insurance_fee: 2000,
              gross_amount: 117000,
              area_id: "area_jkt_cakung",
            },
            first_name: "Budi",
            last_name: "Santoso",
            phone: "08123456789",
            address_1: "Jl. Kesehatan No. 5",
            address_2: "Dekat apotek",
            city: "Jakarta Timur",
            province: "DKI Jakarta",
            postal_code: "13920",
            addr_metadata: { district: "Cakung" },
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }) // no existing shipment
      .mockResolvedValueOnce({
        rows: [{ title: "Masker Medis", variant_sku: "MSK-01", unit_price: "50000", quantity: "2", weight: 300 }],
      })
      .mockResolvedValueOnce({ rows: [] }) // UPDATE "order"

    const createdShipment = {
      id: "shp_new_1",
      order_id: "ord_2",
      display_id: "IDP-20261208-0002",
      provider_mode: "mock",
      biteship_order_id: "bit_new_1",
      waybill_id: "JNE-IDP-9999",
      courier_code: "jne",
      courier_service_code: "reg",
      courier_name: "JNE",
      service_name: "Reguler",
      shipping_fee: 15000,
      insurance_fee: 2000,
      status: "confirmed",
      area_id: "area_jkt_cakung",
      destination_snapshot: {
        recipientName: "Budi Santoso",
        recipientPhone: "08123456789",
        streetAddress: "Jl. Kesehatan No. 5",
        city: "Jakarta Timur",
        district: "Cakung",
        province: "DKI Jakarta",
        postalCode: "13920",
        pinpointNote: "Dekat apotek",
      },
      tracking_history: [],
      delivered_at: null,
      created_at: "2026-12-08T00:00:00Z",
      updated_at: "2026-12-08T00:00:00Z",
    }
    mockCreateShipment.mockResolvedValueOnce({
      waybillId: "JNE-IDP-9999",
      shipment: createdShipment,
    })

    const res = await createAdminShipmentForOrder("IDP-20261208-0002")

    expect(res.shippingMode).toBe("mock")
    expect(res.shipment.waybill_id).toBe("JNE-IDP-9999")
    expect(res.shipment.item_count).toBe(2)
    expect(mockSyncFulfillment).toHaveBeenCalledWith(expect.anything(), "ord_2", "confirmed")
    expect(mockEnqueueDispatched).toHaveBeenCalledWith(
      "ord_2",
      expect.objectContaining({ waybillId: "JNE-IDP-9999" })
    )
  })

  test("listAdminShipments computes counts and filters by status and search query", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          order_id: "ord_a",
          display_id: "IDP-A",
          payment_status: "settlement",
          order_created_at: "2026-12-08T00:00:00Z",
          order_updated_at: "2026-12-08T00:00:00Z",
          order_metadata: { gross_amount: 50000 },
          item_count: 1,
          shipment_id: null,
          shipment_status: null,
          courier_name: null,
          addr_first_name: "Ani",
          addr_phone: "08111",
        },
        {
          order_id: "ord_b",
          display_id: "IDP-B",
          payment_status: "settlement",
          order_created_at: "2026-12-08T00:00:00Z",
          order_updated_at: "2026-12-08T00:00:00Z",
          order_metadata: { gross_amount: 80000 },
          item_count: 2,
          shipment_id: "shp_b",
          biteship_order_id: "bit_b",
          waybill_id: "WB-B",
          shipment_status: "dropping_off",
          shipment_courier_name: "SiCepat",
          addr_first_name: "Candra",
          addr_phone: "08222",
        },
      ],
    })

    const filtered = await listAdminShipments({ status: "in_transit", q: "wb-b" })
    expect(filtered.counts).toEqual({
      all: 2,
      awaiting_shipment: 1,
      confirmed: 0,
      in_transit: 1,
      delivered: 0,
    })
    expect(filtered.shipments.map((s) => s.display_id)).toEqual(["IDP-B"])
  })
})

describe("Shipping label builder & print tracking", () => {
  beforeEach(() => jest.clearAllMocks())

  test("builds shipping label payloads with total weight & marks printed", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            id: "shp_1",
            order_id: "ord_1",
            display_id: "IDP-LBL-1",
            provider_mode: "mock",
            biteship_order_id: "bit_1",
            waybill_id: "WB-1",
            courier_code: "jne",
            courier_service_code: "reg",
            courier_name: "JNE",
            service_name: "REG",
            shipping_fee: "12000",
            insurance_fee: "0",
            status: "confirmed",
            area_id: "area_1",
            destination_snapshot: {
              recipientName: "Dewi",
              recipientPhone: "08123",
              streetAddress: "Jl. Melati",
              city: "Bandung",
              postalCode: "40111",
            },
            tracking_history: [],
            delivered_at: null,
            created_at: "2026-12-08T00:00:00Z",
            updated_at: "2026-12-08T00:00:00Z",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          { order_id: "ord_1", title: "Alkohol Swab", sku: "SWB-1", quantity: "3", weight: "150" },
        ],
      })
      .mockResolvedValueOnce({ rowCount: 1 })

    const labels = await buildShippingLabelsForOrders(["ord_1", "ord_1"])
    expect(labels).toHaveLength(1)
    expect(labels[0]).toMatchObject({
      displayId: "IDP-LBL-1",
      waybillId: "WB-1",
      totalQuantity: 3,
      totalWeightGrams: 450,
    })

    const updated = await markLabelsPrinted(["ord_1"])
    expect(updated).toBe(1)
  })
})
