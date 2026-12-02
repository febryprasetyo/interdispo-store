import {
  LiveBiteshipProvider,
  buildCourierRates,
  getNextSimulatedStatus,
  getWaybillPrefix,
  normalizeBiteshipStatus,
  resetBiteshipWarningForTests,
  resolveBiteshipMode,
} from "../../src/lib/providers/biteship"
import { CheckoutError, simulateAdminShipmentStep } from "../../src/lib/checkout"

describe("Biteship provider factory & webhook secret", () => {
  test("forces mock mode with [provider-warning] once when key is empty or CHANGE_ME*", () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {})
    resetBiteshipWarningForTests()

    expect(resolveBiteshipMode("live", "")).toBe("mock")
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain("[provider-warning]")

    expect(resolveBiteshipMode("live", "CHANGE_ME_API_KEY")).toBe("mock")
    expect(warnSpy).toHaveBeenCalledTimes(1)

    expect(resolveBiteshipMode("live", "biteship_live_abc123")).toBe("live")
    warnSpy.mockRestore()
  })

  test("LiveBiteshipProvider verifies BITESHIP_WEBHOOK_SECRET accurately", () => {
    const live = new LiveBiteshipProvider("biteship_live_key", "super_secret_token")
    expect(live.verifyWebhookSecret("super_secret_token")).toBe(true)
    expect(live.verifyWebhookSecret("wrong_token")).toBe(false)
    expect(live.verifyWebhookSecret(undefined)).toBe(false)
  })
})

describe("Biteship rate calculation & courier catalog", () => {
  test("filters active couriers, hides instant outside Jabodetabek, and applies kg rounding + free shipping", () => {
    const jktRates = buildCourierRates({
      activeCourierCodes: ["gojek", "jne", "sicepat"],
      weightGrams: 1200, // rounds up to 2 kg
      zoneMultiplier: 1.0,
      instantAvailable: true,
      subtotal: 600000,
      freeShippingThreshold: 500000,
      shippingInsuranceFee: 5000,
    })

    expect(jktRates.some((r) => r.courier_code === "gojek" && r.is_instant)).toBe(true)
    const jneReg = jktRates.find((r) => r.courier_code === "jne" && r.courier_service_code === "reg")
    expect(jneReg).toBeDefined()
    expect(jneReg?.price).toBe(0)
    expect(jneReg?.free_shipping_eligible).toBe(true)
    expect(jneReg?.insurance_fee).toBe(5000)

    const gojekInstant = jktRates.find((r) => r.courier_code === "gojek")
    expect(gojekInstant?.price).toBe(44000) // 22000 * 2kg, instant not free-shipping eligible

    const sbyRates = buildCourierRates({
      activeCourierCodes: ["gojek", "jne"],
      weightGrams: 1200,
      zoneMultiplier: 1.5,
      instantAvailable: false,
      subtotal: 100000,
      freeShippingThreshold: 500000,
      shippingInsuranceFee: 5000,
    })
    expect(sbyRates.some((r) => r.courier_code === "gojek")).toBe(false)
    const sbyJne = sbyRates.find((r) => r.courier_code === "jne" && r.courier_service_code === "reg")
    expect(sbyJne?.price).toBe(36000) // 12000 * 2kg * 1.5
  })

  test("generates expected waybill prefixes", () => {
    expect(getWaybillPrefix("jne")).toBe("JNE-IDP")
    expect(getWaybillPrefix("sicepat")).toBe("SCP-IDP")
    expect(getWaybillPrefix("gojek")).toBe("GJK-IDP")
  })
})

describe("Biteship status progression & live simulator guard", () => {
  const prevMode = process.env.BITESHIP_PROVIDER_MODE
  const prevKey = process.env.BITESHIP_API_KEY

  afterEach(() => {
    process.env.BITESHIP_PROVIDER_MODE = prevMode
    process.env.BITESHIP_API_KEY = prevKey
  })

  test("advances confirmed -> picked -> dropping_off -> delivered", () => {
    expect(normalizeBiteshipStatus("CANCELED")).toBe("cancelled")
    expect(getNextSimulatedStatus("confirmed")).toBe("picked")
    expect(getNextSimulatedStatus("picked")).toBe("dropping_off")
    expect(getNextSimulatedStatus("dropping_off")).toBe("delivered")
    expect(getNextSimulatedStatus("delivered")).toBeNull()
  })

  test("simulateAdminShipmentStep returns 403 when BITESHIP_PROVIDER_MODE=live", async () => {
    process.env.BITESHIP_PROVIDER_MODE = "live"
    process.env.BITESHIP_API_KEY = "biteship_live_valid_key"

    await expect(simulateAdminShipmentStep("shp_123")).rejects.toMatchObject({
      status: 403,
      code: "SIMULATOR_DISABLED_IN_LIVE_MODE",
    } satisfies Partial<CheckoutError>)
  })
})
