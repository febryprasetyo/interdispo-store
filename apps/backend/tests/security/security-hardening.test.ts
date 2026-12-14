import { findEnvironmentConfigErrors, getAppEnvironmentInfo } from "../../src/lib/environment"
import { getDemoLoginPresets } from "../../src/lib/environment/demo-logins"
import { isGrossAmountMismatch } from "../../src/lib/providers/midtrans/webhook-processor"

describe("demo login presets", () => {
  it("are never returned in production", () => {
    expect(
      getDemoLoginPresets({ APP_ENVIRONMENT: "production", ENABLE_DEMO_LOGINS: "true", RBAC_DEMO_PASSWORD: "x".repeat(16) })
    ).toEqual([])
  })

  it("are off in sandbox unless explicitly enabled with a password from env", () => {
    expect(getDemoLoginPresets({ APP_ENVIRONMENT: "sandbox" })).toEqual([])
    expect(getDemoLoginPresets({ APP_ENVIRONMENT: "sandbox", ENABLE_DEMO_LOGINS: "true" })).toEqual([])
    const presets = getDemoLoginPresets({
      APP_ENVIRONMENT: "sandbox",
      ENABLE_DEMO_LOGINS: "true",
      RBAC_DEMO_PASSWORD: "local-only-password",
    })
    expect(presets.length).toBeGreaterThan(0)
    expect(presets.every((p) => p.password === "local-only-password")).toBe(true)
  })
})

describe("production environment guards", () => {
  it("refuses Midtrans live mode without a real server key (no silent mock fallback)", () => {
    for (const key of [undefined, "", "CHANGE_ME_MIDTRANS"]) {
      expect(
        findEnvironmentConfigErrors({
          APP_ENVIRONMENT: "production",
          MIDTRANS_PROVIDER_MODE: "live",
          MIDTRANS_IS_PRODUCTION: "true",
          MIDTRANS_SERVER_KEY: key,
        })
      ).toHaveLength(1)
    }
  })

  it("keeps the sandbox switch URL only outside production", () => {
    const env = { ENV_SWITCH_SANDBOX_URL: "http://localhost:9000" }
    expect(getAppEnvironmentInfo({ ...env, APP_ENVIRONMENT: "production" }).switchUrls.sandbox).toBe("")
    expect(getAppEnvironmentInfo({ ...env, APP_ENVIRONMENT: "sandbox" }).switchUrls.sandbox).toBe("http://localhost:9000")
  })
})

describe("Midtrans webhook gross amount check", () => {
  it("accepts matching amounts in Midtrans string format", () => {
    expect(isGrossAmountMismatch("150000", "150000.00")).toBe(false)
    expect(isGrossAmountMismatch(150000, 150000)).toBe(false)
  })

  it("flags different or missing amounts", () => {
    expect(isGrossAmountMismatch("150000", "1000.00")).toBe(true)
    expect(isGrossAmountMismatch("150000", undefined)).toBe(true)
  })

  it("skips the check when the attempt amount is unknown", () => {
    expect(isGrossAmountMismatch(null, "1000.00")).toBe(false)
    expect(isGrossAmountMismatch(undefined, "1000.00")).toBe(false)
  })
})
