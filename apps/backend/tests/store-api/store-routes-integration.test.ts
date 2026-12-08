const mockCompleteCheckout = jest.fn()
const mockTrackOrder = jest.fn()
jest.mock("../../src/lib/checkout", () => {
  const actual = jest.requireActual("../../src/lib/checkout")
  return {
    ...actual,
    completeServerAuthoritativeCheckout: (...args: unknown[]) => mockCompleteCheckout(...args),
    trackOrder: (...args: unknown[]) => mockTrackOrder(...args),
  }
})

const mockValidatePromotionCode = jest.fn()
jest.mock("../../src/lib/promotions", () => ({
  validatePromotionCode: (...args: unknown[]) => mockValidatePromotionCode(...args),
}))

const mockGetRates = jest.fn()
const mockSearchAreas = jest.fn()
jest.mock("../../src/lib/providers/biteship", () => ({
  getShippingMode: () => "mock",
  getShippingProvider: () => ({
    getRates: (...args: unknown[]) => mockGetRates(...args),
    searchAreas: (...args: unknown[]) => mockSearchAreas(...args),
  }),
}))

const mockCreateReturnClaim = jest.fn()
jest.mock("../../src/lib/returns", () => {
  const actual = jest.requireActual("../../src/lib/returns")
  return {
    ...actual,
    createReturnClaim: (...args: unknown[]) => mockCreateReturnClaim(...args),
  }
})

const mockRequireActiveCustomerAuth = jest.fn()
const mockListCustomerOrders = jest.fn()
const mockListCustomerAddresses = jest.fn()
const mockCreateCustomerAddress = jest.fn()
jest.mock("../../src/lib/account", () => {
  const actual = jest.requireActual("../../src/lib/account")
  return {
    ...actual,
    requireActiveCustomerAuth: (...args: unknown[]) => mockRequireActiveCustomerAuth(...args),
    listCustomerOrders: (...args: unknown[]) => mockListCustomerOrders(...args),
    listCustomerAddresses: (...args: unknown[]) => mockListCustomerAddresses(...args),
    createCustomerAddress: (...args: unknown[]) => mockCreateCustomerAddress(...args),
  }
})

import { AccountError } from "../../src/lib/account"
import { CheckoutError } from "../../src/lib/checkout"
import { ReturnsError } from "../../src/lib/returns"
import { POST as checkoutCompletePost } from "../../src/api/store/interdispo/checkout/complete/route"
import { POST as trackOrderPost } from "../../src/api/store/interdispo/track-order/route"
import { POST as promoValidatePost } from "../../src/api/store/interdispo/promotions/validate/route"
import { POST as shippingRatesPost } from "../../src/api/store/interdispo/shipping/rates/route"
import { GET as shippingAreasGet } from "../../src/api/store/interdispo/shipping/areas/route"
import { POST as returnsPost } from "../../src/api/store/interdispo/returns/route"
import { GET as accountOrdersGet } from "../../src/api/store/interdispo/account/orders/route"
import {
  GET as accountAddressesGet,
  POST as accountAddressesPost,
} from "../../src/api/store/interdispo/account/addresses/route"

function makeRes() {
  const json = jest.fn()
  const setHeader = jest.fn()
  const status = jest.fn(() => ({ json }))
  return { res: { status, json, setHeader } as never, status, json, setHeader }
}

const validCheckoutBody = {
  items: [{ variantId: "var_1", quantity: 1 }],
  customer: { name: "Siti Aminah", phone: "081234567890", email: "siti@example.com" },
  shipping: {
    areaId: "area_jkt_cakung",
    streetAddress: "Jl. Kesehatan No. 1",
    postalCode: "13920",
    courierCode: "jne",
    courierServiceCode: "reg",
    insuranceEnabled: false,
  },
  acceptedTerms: true,
  idempotencyKey: "idem_store_route_1",
}

describe("Store API /store/interdispo/* integration tests (A3)", () => {
  beforeEach(() => jest.clearAllMocks())

  describe("POST /store/interdispo/checkout/complete", () => {
    test("returns 400 INVALID_CHECKOUT_INPUT on invalid payload", async () => {
      const { res, status, json } = makeRes()
      await checkoutCompletePost({ body: { items: [] }, headers: {} } as never, res)
      expect(status).toHaveBeenCalledWith(400)
      expect(json).toHaveBeenCalledWith(expect.objectContaining({ code: "INVALID_CHECKOUT_INPUT" }))
    })

    test("returns 201 on new order, 200 on idempotent replay, and forwards extracted clientIp", async () => {
      mockCompleteCheckout.mockResolvedValueOnce({ displayId: "IDP-1", idempotent: false })
      const r1 = makeRes()
      await checkoutCompletePost(
        {
          body: validCheckoutBody,
          headers: { "x-forwarded-for": "203.0.113.5, 10.0.0.1" },
          auth_context: { actor_type: "customer", actor_id: "cus_99" },
        } as never,
        r1.res
      )
      expect(r1.status).toHaveBeenCalledWith(201)
      expect(mockCompleteCheckout).toHaveBeenCalledWith(
        expect.objectContaining({ customerId: "cus_99", clientIp: "203.0.113.5" })
      )

      mockCompleteCheckout.mockResolvedValueOnce({ displayId: "IDP-1", idempotent: true })
      const r2 = makeRes()
      await checkoutCompletePost({ body: validCheckoutBody, headers: {} } as never, r2.res)
      expect(r2.status).toHaveBeenCalledWith(200)
    })

    test("maps 409 stock conflict, 429 unpaid quota, and 500 without leaking internals", async () => {
      mockCompleteCheckout.mockRejectedValueOnce(new CheckoutError(409, "INSUFFICIENT_STOCK", "Stok habis"))
      const r409 = makeRes()
      await checkoutCompletePost({ body: validCheckoutBody, headers: {} } as never, r409.res)
      expect(r409.status).toHaveBeenCalledWith(409)
      expect(r409.json).toHaveBeenCalledWith(expect.objectContaining({ type: "conflict", code: "INSUFFICIENT_STOCK" }))

      mockCompleteCheckout.mockRejectedValueOnce(new CheckoutError(429, "TOO_MANY_UNPAID_ORDERS", "Batas 3 pesanan"))
      const r429 = makeRes()
      await checkoutCompletePost({ body: validCheckoutBody, headers: {} } as never, r429.res)
      expect(r429.status).toHaveBeenCalledWith(429)
      expect(r429.json).toHaveBeenCalledWith(expect.objectContaining({ type: "rate_limit", code: "TOO_MANY_UNPAID_ORDERS" }))

      const errSpy = jest.spyOn(console, "error").mockImplementation(() => {})
      mockCompleteCheckout.mockRejectedValueOnce(new Error("ECONNREFUSED postgres://secret"))
      const r500 = makeRes()
      await checkoutCompletePost({ body: validCheckoutBody, headers: {} } as never, r500.res)
      errSpy.mockRestore()
      expect(r500.status).toHaveBeenCalledWith(500)
      expect(JSON.stringify(r500.json.mock.calls[0][0])).not.toContain("ECONNREFUSED")
    })
  })

  describe("POST /store/interdispo/track-order", () => {
    test("handles 400 validation, 403 auth failure, 404 not found, and 200 with no-store", async () => {
      const r400 = makeRes()
      await trackOrderPost({ body: { displayId: "IDP-1" } } as never, r400.res)
      expect(r400.status).toHaveBeenCalledWith(400)

      mockTrackOrder.mockRejectedValueOnce(new CheckoutError(403, "TRACKING_AUTH_FAILED", "Kontak tidak cocok"))
      const r403 = makeRes()
      await trackOrderPost({ body: { displayId: "IDP-1", contact: "08111" } } as never, r403.res)
      expect(r403.status).toHaveBeenCalledWith(403)
      expect(r403.json).toHaveBeenCalledWith(expect.objectContaining({ type: "unauthorized" }))

      mockTrackOrder.mockRejectedValueOnce(new CheckoutError(404, "ORDER_NOT_FOUND", "Tidak ditemukan"))
      const r404 = makeRes()
      await trackOrderPost({ body: { displayId: "IDP-9", contact: "08111" } } as never, r404.res)
      expect(r404.status).toHaveBeenCalledWith(404)

      mockTrackOrder.mockResolvedValueOnce({ displayId: "IDP-1", status: "completed" })
      const r200 = makeRes()
      await trackOrderPost({ body: { displayId: "IDP-1", contact: "08123" } } as never, r200.res)
      expect(r200.setHeader).toHaveBeenCalledWith("Cache-Control", "no-store")
      expect(r200.status).toHaveBeenCalledWith(200)
    })
  })

  describe("POST /store/interdispo/promotions/validate & shipping routes", () => {
    test("validates promo code and returns 400 on invalid input or expired promo, 200 on valid", async () => {
      const rBad = makeRes()
      await promoValidatePost({ body: { code: "", subtotal: -1 } } as never, rBad.res)
      expect(rBad.status).toHaveBeenCalledWith(400)

      mockValidatePromotionCode.mockResolvedValueOnce({ is_valid: false, message: "Promo habis" })
      const rInvalid = makeRes()
      await promoValidatePost({ body: { code: "EXPIRED", subtotal: 100000 } } as never, rInvalid.res)
      expect(rInvalid.status).toHaveBeenCalledWith(400)
      expect(rInvalid.json).toHaveBeenCalledWith(expect.objectContaining({ code: "PROMOTION_INVALID" }))

      mockValidatePromotionCode.mockResolvedValueOnce({ is_valid: true, discount_amount: 15000 })
      const rOk = makeRes()
      await promoValidatePost({ body: { code: "HEMAT15", subtotal: 100000 } } as never, rOk.res)
      expect(rOk.status).toHaveBeenCalledWith(200)
    })

    test("returns shipping rates (400/200) and shipping areas (200)", async () => {
      const rBadRates = makeRes()
      await shippingRatesPost({ body: {} } as never, rBadRates.res)
      expect(rBadRates.status).toHaveBeenCalledWith(400)

      mockGetRates.mockResolvedValueOnce({ rates: [{ courier_code: "jne" }], freeShippingThreshold: 500000, shippingInsuranceFee: 5000 })
      const rRates = makeRes()
      await shippingRatesPost(
        { body: { areaId: "area_1", destinationPostalCode: "13920", weightGrams: 500, subtotal: 100000 } } as never,
        rRates.res
      )
      expect(rRates.status).toHaveBeenCalledWith(200)

      mockSearchAreas.mockResolvedValueOnce([{ id: "area_1", name: "Cakung" }])
      const rAreas = makeRes()
      await shippingAreasGet({ query: { q: "cakung" } } as never, rAreas.res)
      expect(rAreas.status).toHaveBeenCalledWith(200)
      expect(mockSearchAreas).toHaveBeenCalledWith("cakung")
    })
  })

  describe("POST /store/interdispo/returns & account auth/anti-IDOR routes", () => {
    test("returns route maps ReturnsError 400 and success 201", async () => {
      mockCreateReturnClaim.mockRejectedValueOnce(new ReturnsError(400, "WINDOW_EXPIRED", "Masa klaim habis"))
      const rErr = makeRes()
      await returnsPost({ body: {}, auth_context: {} } as never, rErr.res)
      expect(rErr.status).toHaveBeenCalledWith(400)

      mockCreateReturnClaim.mockResolvedValueOnce({ id: "ret_1" })
      const rOk = makeRes()
      await returnsPost(
        { body: { displayId: "IDP-1" }, auth_context: { actor_type: "customer", actor_id: "cus_1" } } as never,
        rOk.res
      )
      expect(rOk.status).toHaveBeenCalledWith(201)
      expect(mockCreateReturnClaim).toHaveBeenCalledWith({ displayId: "IDP-1" }, "cus_1")
    })

    test("account orders & addresses enforce active customer auth (401) and scope queries to customerId", async () => {
      mockRequireActiveCustomerAuth.mockRejectedValueOnce(new AccountError(401, "UNAUTHORIZED", "Harus login"))
      const r401 = makeRes()
      await accountOrdersGet({} as never, r401.res)
      expect(r401.status).toHaveBeenCalledWith(401)

      mockRequireActiveCustomerAuth.mockResolvedValueOnce("cus_77")
      mockListCustomerOrders.mockResolvedValueOnce([{ display_id: "IDP-77" }])
      const rOrders = makeRes()
      await accountOrdersGet({} as never, rOrders.res)
      expect(mockListCustomerOrders).toHaveBeenCalledWith("cus_77")
      expect(rOrders.status).toHaveBeenCalledWith(200)

      mockRequireActiveCustomerAuth.mockResolvedValueOnce("cus_77")
      mockListCustomerAddresses.mockResolvedValueOnce([{ id: "addr_1" }])
      const rAddrGet = makeRes()
      await accountAddressesGet({} as never, rAddrGet.res)
      expect(mockListCustomerAddresses).toHaveBeenCalledWith("cus_77")
      expect(rAddrGet.status).toHaveBeenCalledWith(200)

      mockRequireActiveCustomerAuth.mockResolvedValueOnce("cus_77")
      mockCreateCustomerAddress.mockResolvedValueOnce({ address: { id: "addr_2" } })
      const rAddrPost = makeRes()
      await accountAddressesPost({ body: { label: "Kantor" } } as never, rAddrPost.res)
      expect(mockCreateCustomerAddress).toHaveBeenCalledWith("cus_77", { label: "Kantor" })
      expect(rAddrPost.status).toHaveBeenCalledWith(201)
    })
  })
})
