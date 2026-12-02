import type { ProviderMode } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { LiveMidtransProvider } from "./live-midtrans"
import { MockMidtransProvider } from "./mock-midtrans"
import type { PaymentGatewayProvider } from "./types"

let loggedWarning = false

/** Resets warning-once state (intended for unit tests). */
export function resetProviderWarningForTests(): void {
  loggedWarning = false
}

/**
 * Resolves Midtrans provider mode from env, forcing `mock` with a startup warning
 * when `MIDTRANS_PROVIDER_MODE=live` but `MIDTRANS_SERVER_KEY` is missing or placeholder.
 */
export function resolveMidtransMode(
  modeEnv: string | undefined = process.env.MIDTRANS_PROVIDER_MODE,
  keyEnv: string | undefined = process.env.MIDTRANS_SERVER_KEY
): ProviderMode {
  const mode = (modeEnv ?? "").trim().toLowerCase()
  const key = (keyEnv ?? "").trim()
  if (mode === "live") {
    if (!key || key.startsWith("CHANGE_ME")) {
      if (!loggedWarning) {
        loggedWarning = true
        console.warn(
          "[provider-warning] MIDTRANS_PROVIDER_MODE=live but MIDTRANS_SERVER_KEY is empty or placeholder; forcing mock mode."
        )
      }
      return "mock"
    }
    return "live"
  }
  return "mock"
}

export function getPaymentMode(): ProviderMode {
  return resolveMidtransMode()
}

export function getPaymentGatewayProvider(): PaymentGatewayProvider {
  const mode = getPaymentMode()
  if (mode === "live") {
    return new LiveMidtransProvider((process.env.MIDTRANS_SERVER_KEY ?? "").trim())
  }
  return new MockMidtransProvider()
}
