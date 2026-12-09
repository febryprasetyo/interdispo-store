import {
  findEnvironmentConfigErrors,
  getAppEnvironment,
  getAppEnvironmentInfo,
} from "../../src/lib/environment"
import { GET as getAdminEnvironment } from "../../src/api/admin/interdispo/environment/route"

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
  })
})
