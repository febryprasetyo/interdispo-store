import { MetaWhatsAppAdapter } from "./providers/meta"
import { MockWhatsAppAdapter } from "./providers/mock"
import { WahaWhatsAppAdapter } from "./providers/waha"
import type { WhatsAppProviderAdapter, WhatsAppProviderName } from "./types"

/** Menentukan nama provider WhatsApp aktif dari env `WA_PROVIDER` (default: `mock`). */
export function resolveWhatsAppProviderName(raw?: string): WhatsAppProviderName {
  const normalized = (raw ?? process.env.WA_PROVIDER ?? "mock").trim().toLowerCase()
  if (normalized === "waha") return "waha"
  if (normalized === "meta") return "meta"
  return "mock"
}

/** Factory adapter WhatsApp multi-provider (`mock` | `waha` | `meta`). */
export function getWhatsAppProvider(
  providerOverride?: WhatsAppProviderName
): WhatsAppProviderAdapter {
  const provider = providerOverride ?? resolveWhatsAppProviderName()
  switch (provider) {
    case "waha":
      return new WahaWhatsAppAdapter()
    case "meta":
      return new MetaWhatsAppAdapter()
    case "mock":
    default:
      return new MockWhatsAppAdapter()
  }
}

export {
  normalizeIndonesianPhone,
  normalizeIndonesianWhatsAppPhone,
} from "./phone-normalizer"
export {
  buildGuestPaymentConfirmationMessage,
  formatOrderItemSummary,
  formatRupiahId,
} from "./templates"
export { MockWhatsAppAdapter, type MockSentMessageRecord } from "./providers/mock"
export { WahaWhatsAppAdapter, type WahaAdapterConfig } from "./providers/waha"
export { MetaWhatsAppAdapter, type MetaAdapterConfig } from "./providers/meta"
export {
  PhoneNormalizationError,
  WhatsAppSendError,
  type ComposedWhatsAppMessage,
  type OrderConfirmationContext,
  type OrderConfirmationItem,
  type WhatsAppProviderAdapter,
  type WhatsAppProviderName,
  type WhatsAppSendErrorOptions,
  type WhatsAppSendInput,
  type WhatsAppSendResult,
  type WhatsAppTemplateParams,
} from "./types"
