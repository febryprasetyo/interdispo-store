import type {
  PaymentChannelConfig,
  PaymentSettingsConfig,
  ProviderMode,
  StoreBadgeConfigItem,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { z } from "zod"
import { defaultPaymentLogoUrl, getAdminStoreConfig, updateStoreConfig } from "../cms/store-config"
import { PAYMENT_SETTINGS_KEY } from "../cms/unification-defaults"
import {
  ensureUnificationSectionsSeeded,
  getPaymentSettingsConfig,
} from "../cms/unification-store"
import { getPgPool } from "../db"
import { getPaymentMode } from "../providers/midtrans"

const channelConfigSchema = z.object({
  id: z.string().trim().min(1),
  group: z.enum(["qris", "va", "ewallet", "card"]),
  label: z.string().trim().min(1),
  shortBadge: z.string().trim().min(1),
  badgeColor: z.string().trim().min(1),
  subtitle: z.string().trim(),
  feeLabel: z.string().trim(),
  settlement: z.string().trim(),
  description: z.string().trim(),
  logoUrl: z.string().trim().max(1000).optional(),
  enabled: z.boolean(),
  sortOrder: z.number().int().min(0),
})

const paymentSettingsSchema = z.object({
  channels: z.array(channelConfigSchema).min(1, "Minimal 1 kanal pembayaran harus dikonfigurasi."),
  qrisExpiryMinutes: z.number().int().min(1).max(1440),
  ewalletExpiryMinutes: z.number().int().min(1).max(1440),
  vaExpiryMinutes: z.number().int().min(5).max(10080),
  autoCancelOnExpiry: z.boolean(),
})

export interface PaymentSettingsResponse {
  settings: PaymentSettingsConfig
  paymentMode: ProviderMode
}

export type PaymentSettingsValidationResult =
  | { success: true; data: PaymentSettingsConfig }
  | { success: false; issues: Array<{ path: string; message: string }> }

/** Validates raw PUT body (accepts root `PaymentSettingsConfig` or `{ settings }`). */
export function validatePaymentSettingsPayload(raw: unknown): PaymentSettingsValidationResult {
  const unwrapped =
    raw && typeof raw === "object" && "settings" in raw && (raw as { settings?: unknown }).settings
      ? (raw as { settings: unknown }).settings
      : raw

  const parsed = paymentSettingsSchema.safeParse(unwrapped)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    }
  }
  return { success: true, data: parsed.data as PaymentSettingsConfig }
}

export async function getPaymentSettingsWithMode(): Promise<PaymentSettingsResponse> {
  const settings = await getPaymentSettingsConfig()
  return { settings, paymentMode: getPaymentMode() }
}

/**
 * Maps enabled payment channels (sorted by `sortOrder`) to `store_config.paymentMethods` badges.
 */
export function buildStorePaymentBadges(channels: PaymentChannelConfig[]): StoreBadgeConfigItem[] {
  return channels
    .filter((c) => c.enabled)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c, index) => {
      const iconUrl = c.logoUrl?.trim() || defaultPaymentLogoUrl(String(c.id))
      return {
        id: `pay-${c.id}`,
        code: String(c.id),
        label: c.shortBadge || c.label,
        ...(iconUrl ? { icon_url: iconUrl } : {}),
        is_active: true,
        sort_order: index + 1,
      }
    })
}

/**
 * Persists `payment_settings` and syncs enabled channels into `store_config.paymentMethods`.
 */
export async function savePaymentSettingsAndSync(
  payload: PaymentSettingsConfig,
  actorEmail: string | null
): Promise<PaymentSettingsResponse> {
  await ensureUnificationSectionsSeeded()
  const sortedChannels = payload.channels
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const normalized: PaymentSettingsConfig = { ...payload, channels: sortedChannels }

  await getPgPool().query(
    `INSERT INTO interdispo_cms_sections (section_key, payload, updated_by, updated_at)
     VALUES ($1, $2::jsonb, $3, NOW())
     ON CONFLICT (section_key)
     DO UPDATE SET payload = EXCLUDED.payload, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
    [PAYMENT_SETTINGS_KEY, JSON.stringify(normalized), actorEmail]
  )

  const currentStoreConfig = await getAdminStoreConfig()
  await updateStoreConfig(
    {
      ...currentStoreConfig,
      paymentMethods: buildStorePaymentBadges(normalized.channels),
    },
    actorEmail
  )

  return { settings: normalized, paymentMode: getPaymentMode() }
}
