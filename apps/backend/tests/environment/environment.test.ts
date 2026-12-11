import {
  findEnvironmentConfigErrors,
  findProductionSecretErrors,
  getAppEnvironment,
  getAppEnvironmentInfo,
} from "../../src/lib/environment"
import { GET as getAdminEnvironment } from "../../src/api/admin/interdispo/environment/route"

const mockAccessLookup = jest.fn(async (userId: string) => ({
  access: { isSuperAdmin: userId === "usr_admin_1" },
}))
jest.mock("../../src/lib/rbac-store", () => ({
  getUserEffectiveAccess: (userId: string) => mockAccessLookup(userId),
}))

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
    // Production never links to the (local-only) sandbox.
    expect(info.switchUrls).toEqual({ production: "https://api.example.id", sandbox: "" })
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

  it("GET /admin/interdispo/environment requires authenticated admin session", async () => {
    const makeRes = () => {
      const headers: Record<string, string> = {}
      let statusCode = 0
      let payload: unknown
      return {
        setHeader: (k: string, v: string) => {
          headers[k] = v
        },
        status: (code: number) => {
          statusCode = code
          return {
            json: (body: unknown) => {
              payload = body
            },
          }
        },
        getResult: () => ({ statusCode, payload, headers }),
      }
    }

    const unauthRes = makeRes()
    await getAdminEnvironment({} as never, unauthRes as never)
    expect(unauthRes.getResult().statusCode).toBe(401)

    const authRes = makeRes()
    await getAdminEnvironment(
      { auth_context: { actor_id: "usr_admin_1" } } as never,
      authRes as never
    )
    expect(authRes.getResult().statusCode).toBe(200)
    expect(authRes.getResult().headers["Cache-Control"]).toBe("no-store")
    expect((authRes.getResult().payload as { environment?: string }).environment).toMatch(
      /^(sandbox|production)$/
    )

    // Non Super Admin: environment is known, but no switch URLs are exposed
    const staffRes = makeRes()
    await getAdminEnvironment(
      { auth_context: { actor_id: "usr_cs_1" } } as never,
      staffRes as never
    )
    expect(staffRes.getResult().statusCode).toBe(200)
    expect((staffRes.getResult().payload as { switchUrls?: object }).switchUrls).toEqual({})
  })
})
