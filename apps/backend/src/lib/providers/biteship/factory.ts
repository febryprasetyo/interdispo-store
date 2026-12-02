import type { ProviderMode } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { LiveBiteshipProvider } from "./live-biteship"
import { MockBiteshipProvider } from "./mock-biteship"
import type { ShippingProvider } from "./types"

let loggedWarning = false

/** Resets warning-once state (intended for unit tests). */
export function resetBiteshipWarningForTests(): void {
  loggedWarning = false
}

/**
 * Resolves Biteship provider mode from env, forcing `mock` with a startup warning
 * when `BITESHIP_PROVIDER_MODE=live` but `BITESHIP_API_KEY` is missing or placeholder.
 */
export function resolveBiteshipMode(
  modeEnv: string | undefined = process.env.BITESHIP_PROVIDER_MODE,
  keyEnv: string | undefined = process.env.BITESHIP_API_KEY
): ProviderMode {
  const mode = (modeEnv ?? "").trim().toLowerCase()
  const key = (keyEnv ?? "").trim()
  if (mode === "live") {
    if (!key || key.startsWith("CHANGE_ME")) {
      if (!loggedWarning) {
        loggedWarning = true
        console.warn(
          "[provider-warning] BITESHIP_PROVIDER_MODE=live but BITESHIP_API_KEY is empty or placeholder; forcing mock mode."
        )
      }
      return "mock"
    }
    return "live"
  }
  return "mock"
}

export function getShippingMode(): ProviderMode {
  return resolveBiteshipMode()
}

export function getShippingProvider(): ShippingProvider {
  const mode = getShippingMode()
  if (mode === "live") {
    return new LiveBiteshipProvider(
      (process.env.BITESHIP_API_KEY ?? "").trim(),
      (process.env.BITESHIP_WEBHOOK_SECRET ?? "").trim()
    )
  }
  return new MockBiteshipProvider()
}
