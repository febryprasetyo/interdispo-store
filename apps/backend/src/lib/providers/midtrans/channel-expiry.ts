import type {
  PaymentChannel,
  PaymentSettingsConfig,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

/** Returns the configured expiry duration in minutes for the given payment channel. */
export function getChannelExpiryMinutes(
  channel: PaymentChannel,
  settings: PaymentSettingsConfig
): number {
  if (channel === "qris") return settings.qrisExpiryMinutes
  if (channel === "gopay" || channel === "shopeepay") return settings.ewalletExpiryMinutes
  return settings.vaExpiryMinutes
}

/** Checks whether the given payment channel is enabled in payment_settings. */
export function isChannelEnabled(
  channel: PaymentChannel,
  settings: PaymentSettingsConfig
): boolean {
  const found = settings.channels.find((c) => c.id === channel)
  return Boolean(found && found.enabled)
}
