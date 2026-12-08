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

const mockGetTracking = jest.fn()
const mockGetRates = jest.fn()
jest.mock("../../src/lib/providers/biteship", () => {
  const actual = jest.requireActual("../../src/lib/providers/biteship")
  return {
    ...actual,
    getShippingProvider: () => ({
      mode: "mock",
      searchAreas: jest.fn(),
      getRates: (...args: unknown[]) => mockGetRates(...args),
      createShipment: jest.fn(),
      getTracking: (...args: unknown[]) => mockGetTracking(...args),
      cancelShipment: jest.fn(),
    }),
  }
})

const mockGetStoreBrandingPolicies = jest.fn()
jest.mock("../../src/lib/cms/unification-store", () => {
  const actual = jest.requireActual("../../src/lib/cms/unification-store")
  return {
    ...actual,
    getStoreBrandingPolicies: (...args: unknown[]) => mockGetStoreBrandingPolicies(...args),
  }
})

import crypto from "crypto"
import {
  CheckoutError,
  completeServerAuthoritativeCheckout,
  trackOrder,
  validateCheckoutInput,
  validateTrackOrderInput,
} from "../../src/lib/checkout"
import { hashGuestToken } from "../../src/lib/payments"

describe("Checkout & tracking input validators", () => {
  test("rejects checkout when acceptedTerms is false or items empty", () => {
    const res = validateCheckoutInput({
      items: [],
      customer: { name: "Budi", phone: "08123456789", email: "budi@example.com" },
      shipping: {
        areaId: "area_jkt_cakung",
        streetAddress: "Jl. Raya Cakung No 1",
        postalCode: "13920",
        courierCode: "jne",
        courierServiceCode: "reg",
        insuranceEnabled: false,
      },
      acceptedTerms: false,
      idempotencyKey: "idem_12345678",
    })
    expect(res.success).toBe(false)
  })

  test("rejects track-order without contact or guestToken", () => {
    const res = validateTrackOrderInput({ displayId: "IDP-20261201-ABCD" })
    expect(res.success).toBe(false)
  })
})

describe("Server-authoritative checkout & stock/idempotency guards", () => {
  beforeEach(() => {
    mockQuery.mockReset()
    mockClientQuery.mockReset()
    mockRelease.mockReset()
    mockConnect.mockClear()
    mockGetRates.mockReset()
  })

  test("returns 409 INSUFFICIENT_STOCK when requested quantity exceeds available stock", async () => {
    mockClientQuery.mockImplementation(async () => ({ rows: [] }))
    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FROM product_variant pv")) {
        return {
          rows: [
            {
              variant_id: "var_1",
              product_id: "prod_1",
              product_title: "Masker Medis",
              variant_title: "Box 50",
              sku: "MSK-01",
              thumbnail: null,
              weight: 300,
              manage_inventory: true,
              allow_backorder: false,
              unit_price: 50000,
              inventory_item_id: "inv_1",
              location_id: "loc_1",
              stocked_quantity: 5,
              reserved_quantity: 3,
            },
          ],
        }
      }
      return { rows: [] }
    })

    await expect(
      completeServerAuthoritativeCheckout({
        items: [{ variantId: "var_1", quantity: 4 }],
        customer: { name: "Siti Aminah", phone: "081234567890", email: "siti@example.com" },
        shipping: {
          areaId: "area_jkt_cakung",
          streetAddress: "Jl. Merdeka No 10",
          postalCode: "13920",
          courierCode: "jne",
          courierServiceCode: "reg",
          insuranceEnabled: false,
        },
        acceptedTerms: true,
        idempotencyKey: "idem_stock_test_1",
      })
    ).rejects.toMatchObject({
      status: 409,
      code: "INSUFFICIENT_STOCK",
    } satisfies Partial<CheckoutError>)
  })

  const variantRow = {
    variant_id: "var_1",
    product_id: "prod_1",
    product_title: "Masker Medis",
    variant_title: "Box 50",
    sku: "MSK-01",
    thumbnail: null,
    weight: 300,
    manage_inventory: true,
    allow_backorder: false,
    unit_price: 100000,
    inventory_item_id: "inv_1",
    location_id: "loc_1",
    stocked_quantity: 10,
    reserved_quantity: 0,
  }

  test("replays existing order on duplicate idempotencyKey without creating new rows", async () => {
    mockQuery.mockImplementation(async (sql: string) =>
      sql.includes("FROM product_variant pv") ? { rows: [variantRow] } : { rows: [] }
    )
    mockGetRates.mockResolvedValue({
      rates: [{ courier_code: "jne", courier_service_code: "reg", price: 12000, insurance_fee: 0 }],
    })
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql === "BEGIN" || sql === "COMMIT") return { rows: [] }
      if (sql.includes("idempotency_key")) {
        return {
          rows: [
            {
              order_id: "ord_existing_1",
              display_id: "IDP-20261201-AAAA",
              payment_mode: "mock",
              shipping_mode: "mock",
              expires_at: new Date("2026-12-02T10:00:00Z"),
              metadata: {
                gross_amount: 112000,
                subtotal: 100000,
                discount_amount: 0,
                shipping_fee: 12000,
                insurance_fee: 0,
              },
            },
          ],
        }
      }
      return { rows: [] }
    })

    const res = await completeServerAuthoritativeCheckout({
      items: [{ variantId: "var_1", quantity: 1 }],
      customer: { name: "Siti Aminah", phone: "081234567890", email: "siti@example.com" },
      shipping: {
        areaId: "area_jkt_cakung",
        streetAddress: "Jl. Merdeka No 10",
        postalCode: "13920",
        courierCode: "jne",
        courierServiceCode: "reg",
        insuranceEnabled: false,
      },
      acceptedTerms: true,
      idempotencyKey: "idem_replay_key_1",
    })

    expect(res.idempotent).toBe(true)
    expect(res.displayId).toBe("IDP-20261201-AAAA")
    expect(res.grossAmount).toBe(112000)
    expect(typeof res.guestToken).toBe("string")
    expect(res.guestToken.length).toBe(48)

    // AC-2: the per-key advisory lock is taken inside the transaction, before the lookup,
    // so a concurrent duplicate waits for the first commit instead of creating a 2nd order.
    const sqls = mockClientQuery.mock.calls.map(([sql]) => String(sql))
    const lockIdx = sqls.findIndex((q) => q.includes("pg_advisory_xact_lock"))
    const lookupIdx = sqls.findIndex((q) => q.includes("idempotency_key"))
    expect(sqls[0]).toBe("BEGIN")
    expect(lockIdx).toBeGreaterThan(0)
    expect(lockIdx).toBeLessThan(lookupIdx)
    expect(mockClientQuery.mock.calls[lockIdx][1]).toEqual(["checkout:idem_replay_key_1"])
    // replay must not insert anything
    expect(sqls.some((q) => q.includes("INSERT INTO"))).toBe(false)
  })

  test("replays the existing order even when re-validation now fails (e.g. last stock taken by the first request)", async () => {
    mockQuery.mockImplementation(async (sql: string) =>
      sql.includes("FROM product_variant pv")
        ? { rows: [{ ...variantRow, stocked_quantity: 1, reserved_quantity: 1 }] }
        : { rows: [] }
    )
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("idempotency_key")) {
        return {
          rows: [
            {
              order_id: "ord_existing_2",
              display_id: "IDP-20261201-BBBB",
              payment_mode: "mock",
              shipping_mode: "mock",
              expires_at: null,
              metadata: { gross_amount: 50000 },
            },
          ],
        }
      }
      return { rows: [] }
    })

    const res = await completeServerAuthoritativeCheckout({
      items: [{ variantId: "var_1", quantity: 1 }],
      customer: { name: "Siti Aminah", phone: "081234567890", email: "siti@example.com" },
      shipping: {
        areaId: "area_jkt_cakung",
        streetAddress: "Jl. Merdeka No 10",
        postalCode: "13920",
        courierCode: "jne",
        courierServiceCode: "reg",
        insuranceEnabled: false,
      },
      acceptedTerms: true,
      idempotencyKey: "idem_replay_key_2",
    })

    expect(res).toMatchObject({ idempotent: true, displayId: "IDP-20261201-BBBB", grossAmount: 50000 })
    expect(mockGetRates).not.toHaveBeenCalled()
  })
})

describe("Live order tracking auth & return eligibility", () => {
  const rawToken = crypto.randomBytes(24).toString("hex")
  const tokenHash = hashGuestToken(rawToken)

  function setupTrackingMocks(deliveredHoursAgo: number) {
    const deliveredAt = new Date(Date.now() - deliveredHoursAgo * 60 * 60 * 1000).toISOString()
    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FROM interdispo_order_meta")) {
        return {
          rows: [
            {
              order_id: "ord_track_1",
              display_id: "IDP-20261201-TRK1",
              guest_token_hash: tokenHash,
              customer_contact: "081234567890",
              payment_status: "settlement",
              order_status: "completed",
              email: "buyer@klinik.id",
              shipping_address_id: "oaddr_1",
              created_at: new Date("2026-12-01T08:00:00Z"),
              metadata: {
                subtotal: 100000,
                discount_amount: 0,
                shipping_fee: 12000,
                insurance_fee: 5000,
                gross_amount: 117000,
                courier_code: "jne",
                courier_name: "JNE",
                service_name: "JNE Reguler",
              },
            },
          ],
        }
      }
      if (sql.includes("FROM order_address")) {
        return {
          rows: [
            {
              first_name: "Klinik",
              last_name: "Sehat",
              address_1: "Jl. Sudirman No 1",
              city: "Jakarta",
              province: "DKI Jakarta",
              postal_code: "10210",
              phone: "081234567890",
            },
          ],
        }
      }
      if (sql.includes("FROM order_item")) {
        return {
          rows: [
            {
              id: "oli_1",
              title: "Sarung Tangan Nitril",
              variant_title: "Size M",
              variant_sku: "GLV-M",
              quantity: "2",
              unit_price: "50000",
              thumbnail: null,
            },
          ],
        }
      }
      if (sql.includes("FROM interdispo_shipments")) {
        return {
          rows: [
            {
              id: "shp_1",
              order_id: "ord_track_1",
              display_id: "IDP-20261201-TRK1",
              provider_mode: "mock",
              biteship_order_id: "btsh_mock_1",
              waybill_id: "JNE-IDP-ABCD",
              courier_code: "jne",
              courier_service_code: "reg",
              courier_name: "JNE",
              service_name: "JNE Reguler",
              shipping_fee: 12000,
              insurance_fee: 5000,
              status: "delivered",
              area_id: "area_jkt_menteng",
              destination_snapshot: {
                recipientName: "Klinik Sehat",
                recipientPhone: "081234567890",
                streetAddress: "Jl. Sudirman No 1",
                city: "Jakarta",
                postalCode: "10210",
              },
              tracking_history: [
                { status: "delivered", note: "Paket diterima", updated_at: deliveredAt },
              ],
              delivered_at: deliveredAt,
              created_at: new Date("2026-12-01T08:30:00Z"),
              updated_at: new Date(deliveredAt),
            },
          ],
        }
      }
      return { rows: [] }
    })

    mockGetStoreBrandingPolicies.mockResolvedValue({
      businessRules: {
        freeShippingThreshold: 500000,
        shippingInsuranceFee: 5000,
        lowStockThreshold: 10,
        returnClaimWindowHours: 72,
      },
    })

    mockGetTracking.mockResolvedValue([
      { status: "delivered", note: "Paket diterima", updated_at: deliveredAt },
    ])
  }

  test("rejects mismatched contact/token with 403 TRACKING_AUTH_FAILED", async () => {
    setupTrackingMocks(10)
    await expect(
      trackOrder({ displayId: "IDP-20261201-TRK1", contact: "wrong@example.com" })
    ).rejects.toMatchObject({
      status: 403,
      code: "TRACKING_AUTH_FAILED",
    } satisfies Partial<CheckoutError>)
  })

  test("authorizes via +62 phone normalization and marks returnEligible=true within window", async () => {
    setupTrackingMocks(12)
    const res = await trackOrder({ displayId: "IDP-20261201-TRK1", contact: "+62 812-3456-7890" })
    expect(res.waybillId).toBe("JNE-IDP-ABCD")
    expect(res.returnEligible).toBe(true)
    expect(res.tracking_history).toHaveLength(1)
  })

  test("authorizes via guestToken and marks returnEligible=false when past returnClaimWindowHours", async () => {
    setupTrackingMocks(96)
    const res = await trackOrder({ displayId: "IDP-20261201-TRK1", guestToken: rawToken })
    expect(res.returnEligible).toBe(false)
  })
})
