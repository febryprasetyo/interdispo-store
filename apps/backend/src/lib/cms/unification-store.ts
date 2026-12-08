import type {
  BestSellersConfig,
  EdukasiSettingsConfig,
  PaymentChannelConfig,
  PaymentSettingsConfig,
  ProviderMode,
  StoreBadgeConfigItem,
  StoreBrandingPoliciesConfig,
  StoreConfigPayload,
  StoreSettingsPublicPayload,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { ensureCmsSeeded } from "./sections-store"
import { getAdminStoreConfig, getPublicStoreConfig, updateStoreConfig } from "./store-config"
import type { StoreSettingsPutSubset } from "./unification-validators"
import {
  BEST_SELLERS_KEY,
  DEFAULT_BEST_SELLERS,
  DEFAULT_EDUKASI_SETTINGS,
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_STORE_BRANDING_POLICIES,
  EDUKASI_SETTINGS_KEY,
  PAYMENT_SETTINGS_KEY,
  STORE_BRANDING_POLICIES_KEY,
  cloneUnificationDefault,
  defaultPaymentChannelLogoUrl,
} from "./unification-defaults"

let unificationSeedPromise: Promise<void> | null = null

const SEED_ENTRIES: Array<[string, unknown]> = [
  [STORE_BRANDING_POLICIES_KEY, DEFAULT_STORE_BRANDING_POLICIES],
  [BEST_SELLERS_KEY, DEFAULT_BEST_SELLERS],
  [EDUKASI_SETTINGS_KEY, DEFAULT_EDUKASI_SETTINGS],
  [PAYMENT_SETTINGS_KEY, DEFAULT_PAYMENT_SETTINGS],
]

/** Lazily seeds unification CMS sections once per process (`ON CONFLICT DO NOTHING`). */
export function ensureUnificationSectionsSeeded(): Promise<void> {
  if (!unificationSeedPromise) {
    unificationSeedPromise = (async () => {
      await ensureCmsSeeded()
      const pool = getPgPool()
      for (const [key, defaultPayload] of SEED_ENTRIES) {
        await pool.query(
          `INSERT INTO interdispo_cms_sections (section_key, payload, updated_by)
           VALUES ($1, $2::jsonb, 'system-seed')
           ON CONFLICT (section_key) DO NOTHING`,
          [key, JSON.stringify(defaultPayload)]
        )
      }
    })().catch((err) => {
      unificationSeedPromise = null
      throw err
    })
  }
  return unificationSeedPromise
}

async function readSectionWithFallback<T>(key: string, fallback: T): Promise<T> {
  try {
    await ensureUnificationSectionsSeeded()
    const res = await getPgPool().query<{ payload: unknown }>(
      `SELECT payload FROM interdispo_cms_sections WHERE section_key = $1`,
      [key]
    )
    const raw = res.rows[0]?.payload
    if (raw && typeof raw === "object") {
      return raw as T
    }
  } catch (err) {
    console.warn(`[cms] Failed to read "${key}", using default:`, (err as Error).message)
  }
  return cloneUnificationDefault(fallback)
}

async function upsertUnificationSection<T>(
  key: string,
  payload: T,
  actorEmail: string | null
): Promise<T> {
  await ensureUnificationSectionsSeeded()
  const res = await getPgPool().query<{ payload: unknown }>(
    `INSERT INTO interdispo_cms_sections (section_key, payload, updated_by, updated_at)
     VALUES ($1, $2::jsonb, $3, NOW())
     ON CONFLICT (section_key)
     DO UPDATE SET payload = EXCLUDED.payload, updated_by = EXCLUDED.updated_by, updated_at = NOW()
     RETURNING payload`,
    [key, JSON.stringify(payload), actorEmail]
  )
  return (res.rows[0]?.payload as T | undefined) ?? payload
}

function mergeBrandingPolicies(raw: Partial<StoreBrandingPoliciesConfig>): StoreBrandingPoliciesConfig {
  const def = cloneUnificationDefault(DEFAULT_STORE_BRANDING_POLICIES)
  return {
    branding: { ...def.branding, ...(raw.branding ?? {}) },
    headerNavLinks: Array.isArray(raw.headerNavLinks) ? raw.headerNavLinks : def.headerNavLinks,
    footerServiceLinks: Array.isArray(raw.footerServiceLinks)
      ? raw.footerServiceLinks
      : def.footerServiceLinks,
    footerInfoLinks: Array.isArray(raw.footerInfoLinks) ? raw.footerInfoLinks : def.footerInfoLinks,
    businessRules: {
      ...def.businessRules,
      ...(raw.businessRules ?? {}),
      loyalty: { ...def.businessRules.loyalty!, ...(raw.businessRules?.loyalty ?? {}) },
    },
    policies: {
      ...def.policies,
      ...(raw.policies ?? {}),
      unboxingPolicyPoints: Array.isArray(raw.policies?.unboxingPolicyPoints)
        ? raw.policies.unboxingPolicyPoints
        : def.policies.unboxingPolicyPoints,
      returnReasons: Array.isArray(raw.policies?.returnReasons)
        ? raw.policies.returnReasons
        : def.policies.returnReasons,
    },
  }
}

export async function getStoreBrandingPolicies(): Promise<StoreBrandingPoliciesConfig> {
  const raw = await readSectionWithFallback(STORE_BRANDING_POLICIES_KEY, DEFAULT_STORE_BRANDING_POLICIES)
  return mergeBrandingPolicies(raw)
}

export async function upsertStoreBrandingPolicies(
  payload: StoreBrandingPoliciesConfig,
  actorEmail: string | null
): Promise<StoreBrandingPoliciesConfig> {
  const saved = await upsertUnificationSection(STORE_BRANDING_POLICIES_KEY, payload, actorEmail)
  return mergeBrandingPolicies(saved)
}

export async function getBestSellersConfig(): Promise<BestSellersConfig> {
  const raw = await readSectionWithFallback(BEST_SELLERS_KEY, DEFAULT_BEST_SELLERS)
  return { ...cloneUnificationDefault(DEFAULT_BEST_SELLERS), ...raw }
}

export async function upsertBestSellersConfig(
  payload: BestSellersConfig,
  actorEmail: string | null
): Promise<BestSellersConfig> {
  const saved = await upsertUnificationSection(BEST_SELLERS_KEY, payload, actorEmail)
  return { ...cloneUnificationDefault(DEFAULT_BEST_SELLERS), ...saved }
}

export async function getEdukasiSettings(): Promise<EdukasiSettingsConfig> {
  const raw = await readSectionWithFallback(EDUKASI_SETTINGS_KEY, DEFAULT_EDUKASI_SETTINGS)
  return { ...cloneUnificationDefault(DEFAULT_EDUKASI_SETTINGS), ...raw }
}

export async function upsertEdukasiSettings(
  payload: EdukasiSettingsConfig,
  actorEmail: string | null
): Promise<EdukasiSettingsConfig> {
  const saved = await upsertUnificationSection(EDUKASI_SETTINGS_KEY, payload, actorEmail)
  return { ...cloneUnificationDefault(DEFAULT_EDUKASI_SETTINGS), ...saved }
}

export async function getPaymentSettingsConfig(): Promise<PaymentSettingsConfig> {
  const raw = await readSectionWithFallback(PAYMENT_SETTINGS_KEY, DEFAULT_PAYMENT_SETTINGS)
  const def = cloneUnificationDefault(DEFAULT_PAYMENT_SETTINGS)
  return {
    ...def,
    ...raw,
    // Kanal lama yang belum punya logoUrl memakai logo bawaan di Garage.
    channels: (Array.isArray(raw.channels) ? raw.channels : def.channels).map((c) => ({
      ...c,
      logoUrl: c.logoUrl ?? defaultPaymentChannelLogoUrl(String(c.id)),
    })),
  }
}

export interface AdminStoreSettingsResponse {
  storeBrandingPolicies: StoreBrandingPoliciesConfig
  storeConfig: StoreConfigPayload
  bestSellers: BestSellersConfig
  edukasiSettings: EdukasiSettingsConfig
}

export type AdminStoreSettingsBundle = AdminStoreSettingsResponse

export async function getAdminStoreSettings(): Promise<AdminStoreSettingsResponse> {
  const [storeBrandingPolicies, storeConfig, bestSellers, edukasiSettings] = await Promise.all([
    getStoreBrandingPolicies(),
    getAdminStoreConfig(),
    getBestSellersConfig(),
    getEdukasiSettings(),
  ])
  return { storeBrandingPolicies, storeConfig, bestSellers, edukasiSettings }
}

export const buildAdminStoreSettingsPayload = getAdminStoreSettings

export async function saveAdminStoreSettings(
  patch: StoreSettingsPutSubset,
  actorEmail: string | null
): Promise<AdminStoreSettingsResponse> {
  const tasks: Array<Promise<unknown>> = []
  if (patch.storeBrandingPolicies) {
    tasks.push(upsertStoreBrandingPolicies(patch.storeBrandingPolicies, actorEmail))
  }
  if (patch.storeConfig) {
    tasks.push(updateStoreConfig(patch.storeConfig, actorEmail))
  }
  if (patch.bestSellers) {
    tasks.push(upsertBestSellersConfig(patch.bestSellers, actorEmail))
  }
  if (patch.edukasiSettings) {
    tasks.push(upsertEdukasiSettings(patch.edukasiSettings, actorEmail))
  }
  await Promise.all(tasks)
  return getAdminStoreSettings()
}

function resolveMode(modeEnv: string | undefined, keyEnv: string | undefined): ProviderMode {
  const key = (keyEnv ?? "").trim()
  if (modeEnv === "live" && key.length > 0 && !key.startsWith("CHANGE_ME")) {
    return "live"
  }
  return "mock"
}

function activeSortedChannels(channels: PaymentChannelConfig[]): PaymentChannelConfig[] {
  return channels
    .filter((c) => c.enabled)
    .map((c) => ({ ...c }))
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function buildPublicStoreSettingsPayload(): Promise<StoreSettingsPublicPayload> {
  const [brandingPolicies, edukasiSettings, paymentSettings, storeConfig] = await Promise.all([
    getStoreBrandingPolicies(),
    getEdukasiSettings(),
    getPaymentSettingsConfig(),
    getPublicStoreConfig(),
  ])

  const shippingPartners: StoreBadgeConfigItem[] = storeConfig.shippingPartners
    .filter((s) => s.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)

  return {
    branding: brandingPolicies.branding,
    businessRules: brandingPolicies.businessRules,
    policies: brandingPolicies.policies,
    edukasiSettings,
    paymentMethods: activeSortedChannels(paymentSettings.channels),
    shippingPartners,
    paymentMode: resolveMode(process.env.MIDTRANS_PROVIDER_MODE, process.env.MIDTRANS_SERVER_KEY),
    shippingMode: resolveMode(process.env.BITESHIP_PROVIDER_MODE, process.env.BITESHIP_API_KEY),
  }
}
