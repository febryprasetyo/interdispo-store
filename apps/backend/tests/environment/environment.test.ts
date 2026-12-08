import {
  findEnvironmentConfigErrors,
  findProductionSecretErrors,
  getAppEnvironment,
  getAppEnvironmentInfo,
} from "../../src/lib/environment"

describe("app environment (production vs sandbox)", () => {
  it("defaults to sandbox when APP_ENVIRONMENT is missing or unknown", () => {
    expect(getAppEnvironment({})).toBe("sandbox")
    expect(getAppEnvironment({ APP_ENVIRONMENT: "staging" })).toBe("sandbox")
    expect(getAppEnvironment({ APP_ENVIRONMENT: " Production " })).toBe("production")
  })

  it("rejects production Midtrans flags or keys in sandbox", () => {
    expect(findEnvironmentConfigErrors({ APP_ENVIRONMENT: "sandbox", MIDTRANS_IS_PRODUCTION: "true" })).toHaveLength(1)
    expect(
      findEnvironmentConfigErrors({
        APP_ENVIRONMENT: "sandbox",
        MIDTRANS_PROVIDER_MODE: "live",
        MIDTRANS_SERVER_KEY: "Mid-server-live",
      })
    ).toHaveLength(1)
    expect(
      findEnvironmentConfigErrors({
        APP_ENVIRONMENT: "sandbox",
        MIDTRANS_PROVIDER_MODE: "live",
        MIDTRANS_SERVER_KEY: "SB-Mid-server-test",
        MIDTRANS_IS_PRODUCTION: "false",
      })
    ).toEqual([])
  })

  it("rejects sandbox keys in production live mode but allows mock before go-live", () => {
    expect(
      findEnvironmentConfigErrors({
        APP_ENVIRONMENT: "production",
        MIDTRANS_PROVIDER_MODE: "live",
        MIDTRANS_SERVER_KEY: "SB-Mid-server-test",
        MIDTRANS_IS_PRODUCTION: "false",
      })
    ).toHaveLength(2)
    expect(findEnvironmentConfigErrors({ APP_ENVIRONMENT: "production", MIDTRANS_PROVIDER_MODE: "mock" })).toEqual([])
  })

  it("reports switch URLs without trailing slashes and live flags", () => {
    const info = getAppEnvironmentInfo({
      APP_ENVIRONMENT: "production",
      ENV_SWITCH_PRODUCTION_URL: "https://api.example.id/",
      ENV_SWITCH_SANDBOX_URL: "https://sandbox-api.example.id",
      MIDTRANS_PROVIDER_MODE: "live",
      MIDTRANS_IS_PRODUCTION: "true",
      BITESHIP_PROVIDER_MODE: "mock",
    })
    expect(info.switchUrls).toEqual({ production: "https://api.example.id", sandbox: "https://sandbox-api.example.id" })
    expect(info.paymentLive).toBe(true)
    expect(info.shippingLive).toBe(false)
  })

  it("enforces strong JWT/COOKIE/GUEST_TOKEN secrets only in production", () => {
    expect(findProductionSecretErrors({ NODE_ENV: "development" })).toEqual([])
    expect(findProductionSecretErrors({ NODE_ENV: "test" })).toEqual([])
    expect(
      findProductionSecretErrors({ NODE_ENV: "production", MEDUSA_SKIP_SECRET_CHECK: "1" })
    ).toEqual([])

    const errs = findProductionSecretErrors({
      NODE_ENV: "production",
      JWT_SECRET: "supersecret-jwt-key-dev-only",
      COOKIE_SECRET: "short",
      GUEST_TOKEN_HMAC_SECRET: "",
    })
    expect(errs).toHaveLength(3)

    expect(
      findProductionSecretErrors({
        NODE_ENV: "production",
        JWT_SECRET: "prod_jwt_signing_secret_9a8b7c6d5e4f",
        COOKIE_SECRET: "prod_cookie_secret_1f2e3d4c5b6a7980",
        GUEST_TOKEN_HMAC_SECRET: "prod_guest_hmac_secret_0a1b2c3d4e5f",
      })
    ).toEqual([])
  })
})
