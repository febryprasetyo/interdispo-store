const mockQuery = jest.fn()
const mockConnect = jest.fn()

jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
    connect: mockConnect,
  }),
}))

const mockGetTracking = jest.fn()
jest.mock("../../src/lib/providers/biteship", () => {
  const actual = jest.requireActual("../../src/lib/providers/biteship")
  return {
    ...actual,
    getShippingProvider: () => ({
      mode: "mock",
      searchAreas: jest.fn(),
      getRates: jest.fn(),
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

import { CheckoutError } from "../../src/lib/checkout/types"
import { trackOrder } from "../../src/lib/checkout/tracking-service"
import { signTrackingToken, verifyTrackingToken } from "../../src/lib/checkout/tracking-token"
import { hashGuestToken } from "../../src/lib/payments"

describe("Stateless HMAC-SHA256 tracking token", () => {
  const originalSecret = process.env.TRACKING_TOKEN_SECRET

  beforeEach(() => {
    process.env.TRACKING_TOKEN_SECRET = "unit-test-tracking-secret-key-2026"
  })

  afterAll(() => {
    if (originalSecret === undefined) {
      delete process.env.TRACKING_TOKEN_SECRET
    } else {
      process.env.TRACKING_TOKEN_SECRET = originalSecret
    }
  })

  test("signTrackingToken produces <payloadB64Url>.<sigB64Url> format", () => {
    const token = signTrackingToken("IDP-20261202-1001")
    const parts = token.split(".")
    expect(parts).toHaveLength(2)
    expect(parts[0]).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(parts[1]).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  test("verifyTrackingToken accepts valid token with case-insensitive displayId", () => {
    const token = signTrackingToken("IDP-20261202-1001")
    const result = verifyTrackingToken(token, "idp-20261202-1001")
    expect(result).toEqual({
      valid: true,
      displayId: "IDP-20261202-1001",
    })
  })

  test("verifyTrackingToken rejects mismatched displayId", () => {
    const token = signTrackingToken("IDP-20261202-1001")
    const result = verifyTrackingToken(token, "IDP-20261202-9999")
    expect(result.valid).toBe(false)
  })

  test("verifyTrackingToken rejects 1-character tampered signature", () => {
    const token = signTrackingToken("IDP-20261202-1001")
    const [payload, sig] = token.split(".")
    const lastChar = sig.slice(-1)
    const replacement = lastChar === "A" ? "B" : "A"
    const tampered = `${payload}.${sig.slice(0, -1)}${replacement}`
    const result = verifyTrackingToken(tampered, "IDP-20261202-1001")
    expect(result.valid).toBe(false)
  })

  test("verifyTrackingToken rejects malformed tokens", () => {
    expect(verifyTrackingToken("", "IDP-20261202-1001").valid).toBe(false)
    expect(verifyTrackingToken("not-a-valid-token", "IDP-20261202-1001").valid).toBe(false)
    expect(verifyTrackingToken("a.b.c", "IDP-20261202-1001").valid).toBe(false)
    expect(verifyTrackingToken("!!!.???", "IDP-20261202-1001").valid).toBe(false)
  })

  test("verifyTrackingToken rejects expired token", () => {
    const expiredToken = signTrackingToken("IDP-20261202-1001", -10)
    const result = verifyTrackingToken(expiredToken, "IDP-20261202-1001")
    expect(result.valid).toBe(false)
  })
})

describe("trackOrder() integration with HMAC magic link, legacy guest_token_hash, and contact auth", () => {
  const legacyRawToken = "legacy-guest-token-hex-123456"

  function setupOrderMocks() {
    mockQuery.mockReset()
    mockGetTracking.mockReset()
    mockGetStoreBrandingPolicies.mockReset()

    const legacyHash = hashGuestToken(legacyRawToken)
    const createdAt = new Date("2026-12-02T07:00:00Z")

    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FROM interdispo_order_meta m")) {
        return {
          rows: [
            {
              order_id: "ord_magic_1",
              display_id: "IDP-20261202-1001",
              guest_token_hash: legacyHash,
              customer_contact: "budi@example.com",
              payment_status: "settlement",
              order_status: "pending",
              email: "budi@example.com",
              shipping_address_id: "addr_1",
              created_at: createdAt,
              metadata: {
                customer_name: "Budi Santoso",
                customer_phone: "081234567890",
                gross_amount: 145000,
              },
            },
          ],
        }
      }
      if (sql.includes("FROM order_address")) {
        return {
          rows: [
            {
              first_name: "Budi",
              last_name: "Santoso",
              address_1: "Jl. Kesehatan No. 10",
              city: "Jakarta",
              province: "DKI Jakarta",
              postal_code: "10110",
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
              title: "Masker Medis 3-Ply",
              variant_title: "Box 50 pcs",
              variant_sku: "MSK-3P",
              quantity: "2",
              unit_price: "50000",
              thumbnail: null,
            },
          ],
        }
      }
      if (sql.includes("FROM interdispo_shipments")) {
        return { rows: [] }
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
  }

  beforeEach(() => {
    process.env.TRACKING_TOKEN_SECRET = "unit-test-tracking-secret-key-2026"
    setupOrderMocks()
  })

  test("authorizes via valid HMAC magic link token", async () => {
    const signedToken = signTrackingToken("IDP-20261202-1001")
    const res = await trackOrder({
      displayId: "IDP-20261202-1001",
      guestToken: signedToken,
    })
    expect(res.orderId).toBe("ord_magic_1")
    expect(res.displayId).toBe("IDP-20261202-1001")
    expect(res.paymentStatus).toBe("settlement")
  })

  test("still authorizes via legacy guest_token_hash", async () => {
    const res = await trackOrder({
      displayId: "IDP-20261202-1001",
      guestToken: legacyRawToken,
    })
    expect(res.orderId).toBe("ord_magic_1")
  })

  test("still authorizes via contact (phone/email)", async () => {
    const res = await trackOrder({
      displayId: "IDP-20261202-1001",
      contact: "+62 812-3456-7890",
    })
    expect(res.orderId).toBe("ord_magic_1")
  })

  test("rejects with 403 TRACKING_AUTH_FAILED when magic link, legacy token, and contact are all invalid", async () => {
    const wrongOrderToken = signTrackingToken("IDP-20261202-9999")
    await expect(
      trackOrder({
        displayId: "IDP-20261202-1001",
        guestToken: wrongOrderToken,
        contact: "stranger@example.com",
      })
    ).rejects.toMatchObject({
      status: 403,
      code: "TRACKING_AUTH_FAILED",
    } satisfies Partial<CheckoutError>)
  })
})
