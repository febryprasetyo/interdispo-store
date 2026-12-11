const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
  }),
}))

jest.mock("../../src/lib/cms/store-config", () => ({
  getPublicStoreConfig: jest.fn(async () => ({
    shippingPartners: [
      { code: "jne", is_active: true },
      { code: "sicepat", is_active: false },
    ],
  })),
}))

jest.mock("../../src/lib/cms/unification-store", () => ({
  getStoreBrandingPolicies: jest.fn(async () => ({
    businessRules: { freeShippingThreshold: 500000, shippingInsuranceFee: 5000 },
  })),
}))

jest.mock("../../src/lib/cms/sections-store", () => ({
  getCmsSectionPayload: jest.fn(async () => ({
    csCard: { whatsappNumber: "6287834928999" },
  })),
}))

import {
  BITESHIP_INSUFFICIENT_BALANCE_MESSAGE,
  BiteshipProviderError,
  LiveBiteshipProvider,
  MockBiteshipProvider,
  loadShippingConfigFromDb,
  resolveWarehouseOrigin,
  saveShipmentRecord,
} from "../../src/lib/providers/biteship"

const baseShipmentParams = {
  orderId: "ord_shp_1",
  displayId: "IDP-20261208-SHP1",
  providerMode: "mock" as const,
  biteshipOrderId: "btsh_1",
  waybillId: "JNE-123",
  courierCode: "jne",
  courierServiceCode: "reg",
  courierName: "JNE",
  serviceName: "REG",
  shippingFee: 12000,
  insuranceFee: 5000,
  status: "confirmed",
  areaId: "area_jkt_cakung",
  destination: {
    recipientName: "Rina",
    recipientPhone: "08123456789",
    streetAddress: "Jl. Raya Cakung",
    city: "Jakarta Timur",
    postalCode: "13920",
  },
  initialEvent: {
    status: "confirmed",
    note: "Dibuat",
    updated_at: "2026-12-08T00:00:00Z",
  },
}

function dbRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "shp_row_1",
    order_id: "ord_shp_1",
    display_id: "IDP-20261208-SHP1",
    provider_mode: "mock",
    biteship_order_id: "btsh_1",
    waybill_id: "JNE-123",
    courier_code: "jne",
    courier_service_code: "reg",
    courier_name: "JNE",
    service_name: "REG",
    shipping_fee: "12000",
    insurance_fee: "5000",
    status: "confirmed",
    area_id: "area_jkt_cakung",
    destination_snapshot: baseShipmentParams.destination,
    tracking_history: [baseShipmentParams.initialEvent],
    delivered_at: null,
    created_at: "2026-12-08T00:00:00Z",
    updated_at: "2026-12-08T00:00:00Z",
    ...overrides,
  }
}

describe("shipment-store (config, origin, saveShipmentRecord)", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockQuery.mockReset()
  })

  test("loadShippingConfigFromDb loads active couriers & rules from CMS stores", async () => {
    const cfg = await loadShippingConfigFromDb()
    expect(cfg).toEqual({
      activeCourierCodes: ["jne"],
      freeShippingThreshold: 500000,
      shippingInsuranceFee: 5000,
    })
  })

  test("resolveWarehouseOrigin reads stock_location and falls back to CMS WhatsApp phone", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ name: "Gudang Utama", address_1: "Jl. Rawagelam", postal_code: "13930", phone: null }],
    })
    const origin = await resolveWarehouseOrigin()
    expect(origin.contactName).toBe("Gudang Utama")
    expect(origin.contactPhone).toBe("087834928999")
  })

  test("saveShipmentRecord inserts new shipment and updates existing shipment", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [dbRow()] })
    const inserted = await saveShipmentRecord(baseShipmentParams)
    expect(inserted.waybill_id).toBe("JNE-123")

    mockQuery
      .mockResolvedValueOnce({ rows: [dbRow()] })
      .mockResolvedValueOnce({ rows: [dbRow({ waybill_id: "JNE-UPDATED" })] })
    const updated = await saveShipmentRecord({ ...baseShipmentParams, waybillId: "JNE-UPDATED" })
    expect(updated.waybill_id).toBe("JNE-UPDATED")
  })
})

describe("MockBiteshipProvider (areas, rates, shipment, tracking, cancel)", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockQuery.mockReset()
  })

  test("searches areas, creates shipment, reads tracking, and cancels", async () => {
    const provider = new MockBiteshipProvider()
    let hasShipment = false
    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("INSERT INTO interdispo_shipping_areas")) {
        return { rows: [] }
      }
      if (sql.includes("FROM interdispo_shipping_areas")) {
        return {
          rows: [
            {
              id: "area_jkt_cakung",
              label: "Cakung, Jakarta Timur",
              city: "Jakarta Timur",
              district: "Cakung",
              province: "DKI Jakarta",
              postal_code: "13920",
              zone_multiplier: "1.0",
              instant_available: true,
            },
          ],
        }
      }
      if (sql.includes("SELECT * FROM interdispo_shipments WHERE order_id")) {
        return { rows: hasShipment ? [dbRow()] : [] }
      }
      if (sql.includes("INSERT INTO interdispo_shipments")) {
        hasShipment = true
        return { rows: [dbRow()] }
      }
      if (sql.includes("FROM interdispo_shipments")) {
        return { rows: [dbRow()] }
      }
      if (sql.includes("UPDATE interdispo_shipments")) {
        return { rows: [dbRow({ status: "cancelled" })] }
      }
      return { rows: [] }
    })

    const areas = await provider.searchAreas("Jakarta")
    expect(areas[0].id).toBe("area_jkt_cakung")

    const created = await provider.createShipment({
      orderId: "ord_shp_1",
      displayId: "IDP-20261208-SHP1",
      courierCode: "jne",
      courierServiceCode: "reg",
      courierName: "JNE",
      serviceName: "REG",
      shippingFee: 12000,
      insuranceFee: 5000,
      areaId: "area_jkt_cakung",
      destination: baseShipmentParams.destination,
      items: [{ name: "Masker", value: 50000, quantity: 1, weightGrams: 200 }],
    })
    expect(created.waybillId).toMatch(/^JNE-IDP-[0-9A-F]{8}$/)

    const tracking = await provider.getTracking("btsh_1")
    expect(tracking).toHaveLength(1)

    const cancelled = await provider.cancelShipment("btsh_1")
    expect(cancelled).toMatchObject({ cancelled: true, status: "cancelled" })
  })
})

describe("LiveBiteshipProvider (HTTP API)", () => {
  const originalFetch = global.fetch

  afterEach(() => {
    global.fetch = originalFetch
  })

  test("searchAreas, getRates (including free shipping eligibility), and createShipment", async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          pricing: [
            { courier_code: "jne", courier_service_code: "reg", courier_name: "JNE", courier_service_name: "REG", price: 12000 },
            { courier_code: "gojek", courier_service_code: "instant", courier_name: "Gojek", courier_service_name: "Instant", price: 35000 },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: "bit_live_1", status: "confirmed", courier: { waybill_id: "JNE-LIVE-1" } }),
      })
    global.fetch = mockFetch as unknown as typeof fetch

    mockQuery
      .mockResolvedValueOnce({ rows: [{ name: "Gudang", address_1: "Jl. A", postal_code: "13930", phone: "0811" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [dbRow({ provider_mode: "live", waybill_id: "JNE-LIVE-1" })] })

    const provider = new LiveBiteshipProvider("biteship_test_key")

    const rates = await provider.getRates({
      areaId: "IDN.JKT.1",
      destinationPostalCode: "13920",
      weightGrams: 500,
      subtotal: 600000,
    })
    expect(rates.rates[0].price).toBe(0) // qualifies free shipping
    expect(rates.rates[1].price).toBe(35000) // instant not free

    const shipment = await provider.createShipment({
      orderId: "ord_shp_1",
      displayId: "IDP-20261208-SHP1",
      courierCode: "jne",
      courierServiceCode: "reg",
      courierName: "JNE",
      serviceName: "REG",
      shippingFee: 12000,
      insuranceFee: 0,
      areaId: "IDN.JKT.1",
      destination: baseShipmentParams.destination,
      items: [{ name: "Masker", value: 50000, quantity: 1, weightGrams: 200 }],
      origin: {
        contactName: "Gudang",
        contactPhone: "0811",
        address: "Jl. A",
        postalCode: "13930",
        areaId: "area_jkt_cakung",
        latitude: -6.19,
        longitude: 106.91,
      },
    })
    expect(shipment.waybillId).toBe("JNE-LIVE-1")
  })

  test("searchAreas reads the local area directory and never calls the Biteship Maps API", async () => {
    const mockFetch = jest.fn()
    global.fetch = mockFetch as unknown as typeof fetch
    mockQuery.mockReset()
    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("village IS NOT NULL")) return { rows: [{ "?column?": 1 }] }
      if (sql.includes("FROM interdispo_shipping_areas")) {
        return {
          rows: [
            {
              id: "idw_3175061006",
              label: "Cakung Barat, Cakung, Kota Jakarta Timur, DKI Jakarta 13910",
              city: "Kota Jakarta Timur",
              district: "Cakung",
              province: "DKI Jakarta",
              village: "Cakung Barat",
              postal_code: "13910",
              zone_multiplier: "1.00",
              instant_available: true,
              latitude: -6.17742,
              longitude: 106.93152,
            },
          ],
        }
      }
      return { rows: [] }
    })

    const provider = new LiveBiteshipProvider("biteship_test_key")
    const areas = await provider.searchAreas("cakung barat")
    expect(mockFetch).not.toHaveBeenCalled()
    expect(areas[0]).toMatchObject({
      id: "idw_3175061006",
      village: "Cakung Barat",
      postalCode: "13910",
      latitude: -6.17742,
    })
  })

  test("getTracking, cancelShipment, verifyWebhookSecret, and non-OK HTTP error handling", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ history: [{ status: "picked", note: "Picked up", updated_at: "2026-12-08T01:00:00Z" }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: "cancelled" }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: "Invalid API key" }),
      }) as unknown as typeof fetch

    const provider = new LiveBiteshipProvider("biteship_key", "wh_secret_123")
    await expect(provider.getTracking("bit_1")).resolves.toEqual([
      { status: "picked", note: "Picked up", updated_at: "2026-12-08T01:00:00Z" },
    ])
    await expect(provider.cancelShipment("bit_1")).resolves.toEqual({
      biteshipOrderId: "bit_1",
      status: "cancelled",
      cancelled: true,
    })
    await expect(provider.getTracking("bit_2")).rejects.toThrow(/Invalid API key/)

    expect(provider.verifyWebhookSecret("wh_secret_123")).toBe(true)
    expect(provider.verifyWebhookSecret("wrong")).toBe(false)
    expect(provider.verifyWebhookSecret(undefined)).toBe(false)
  })

  test("maps Biteship HTTP 402 / code 40200000 to BiteshipProviderError(BITESHIP_INSUFFICIENT_BALANCE)", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 402,
        json: async () => ({
          success: false,
          code: 40200000,
          error: "You do not have sufficient balance to create this order",
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          success: false,
          code: 40200000,
          error: "Insufficient balance",
        }),
      }) as unknown as typeof fetch

    const provider = new LiveBiteshipProvider("biteship_live_key")

    for (let i = 0; i < 2; i++) {
      let caught: unknown
      try {
        await provider.createShipment({
          orderId: "ord_shp_402",
          displayId: "IDP-20261209-402",
          courierCode: "jne",
          courierServiceCode: "reg",
          courierName: "JNE",
          serviceName: "REG",
          shippingFee: 12000,
          insuranceFee: 0,
          areaId: "IDN.JKT.1",
          destination: baseShipmentParams.destination,
          items: [{ name: "Masker", value: 50000, quantity: 1, weightGrams: 200 }],
          origin: {
            contactName: "Gudang",
            contactPhone: "0811",
            address: "Jl. A",
            postalCode: "13930",
            latitude: -6.19,
            longitude: 106.91,
          },
        })
      } catch (err) {
        caught = err
      }
      expect(caught).toBeInstanceOf(BiteshipProviderError)
      const typed = caught as BiteshipProviderError
      expect(typed.httpStatus).toBe(402)
      expect(typed.code).toBe("BITESHIP_INSUFFICIENT_BALANCE")
      expect(typed.message).toBe(BITESHIP_INSUFFICIENT_BALANCE_MESSAGE)
    }
  })

  test("MockBiteshipProvider simulates insufficient balance via flag, orderNote tag, or env var", async () => {
    const provider = new MockBiteshipProvider()
    const baseInput = {
      orderId: "ord_shp_mock_402",
      displayId: "IDP-20261209-MOCK402",
      courierCode: "jne",
      courierServiceCode: "reg",
      courierName: "JNE",
      serviceName: "REG",
      shippingFee: 12000,
      insuranceFee: 0,
      areaId: "area_jkt_cakung",
      destination: baseShipmentParams.destination,
      items: [{ name: "Masker", value: 50000, quantity: 1, weightGrams: 200 }],
    }

    await expect(
      provider.createShipment({ ...baseInput, simulateError: "insufficient_balance" })
    ).rejects.toMatchObject({
      httpStatus: 402,
      code: "BITESHIP_INSUFFICIENT_BALANCE",
      message: BITESHIP_INSUFFICIENT_BALANCE_MESSAGE,
    })

    await expect(
      provider.createShipment({
        ...baseInput,
        orderNote: "Tes QA [SIMULATE_INSUFFICIENT_BALANCE]",
      })
    ).rejects.toMatchObject({
      httpStatus: 402,
      code: "BITESHIP_INSUFFICIENT_BALANCE",
    })

    const prevEnv = process.env.BITESHIP_MOCK_FORCE_INSUFFICIENT_BALANCE
    process.env.BITESHIP_MOCK_FORCE_INSUFFICIENT_BALANCE = "true"
    try {
      await expect(provider.createShipment(baseInput)).rejects.toMatchObject({
        httpStatus: 402,
        code: "BITESHIP_INSUFFICIENT_BALANCE",
      })
    } finally {
      if (prevEnv === undefined) {
        delete process.env.BITESHIP_MOCK_FORCE_INSUFFICIENT_BALANCE
      } else {
        process.env.BITESHIP_MOCK_FORCE_INSUFFICIENT_BALANCE = prevEnv
      }
    }
  })
})
