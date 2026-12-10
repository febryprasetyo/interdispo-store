import type {
  StoreBadgeConfigItem,
  StoreConfigPayload,
  StoreMarketplaceConfigItem,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { CmsStoreError } from "./articles-store"
import { ensureCmsSeeded } from "./sections-store"
import { validateStoreConfigPayload } from "./unification-validators"
import { storefrontAssetUrl } from "./media-assets"

export const STORE_CONFIG_SECTION_KEY = "store_config"

export type { StoreBadgeConfigItem, StoreConfigPayload, StoreMarketplaceConfigItem }

/** Logo bawaan kurir Biteship di Garage (`storefront-assets/courier/`). */
export const COURIER_LOGO_FILES: Record<string, string> = {
  grab: "grab.png",
  grabexpress: "grab.png",
  jne: "jne.png",
  sicepat: "sicepat.png",
  anteraja: "anteraja.png",
  borzo: "borzo.png",
  dash_express: "dash_express.png",
  deliveree: "deliveree.png",
  gojek: "gojek.png",
  gosend: "gojek.png",
  idexpress: "idexpress.png",
  id_express: "idexpress.png",
  jnt: "jnt.png",
  jnt_cargo: "jnt_cargo.png",
  jntcargo: "jnt_cargo.png",
  lalamove: "lalamove.png",
  lion: "lion.png",
  paxel: "paxel.png",
  pos: "pos.png",
  posindonesia: "pos.png",
  rpx: "rpx.png",
  sap: "sap.png",
  sentralcargo: "sentralcargo.png",
  tiki: "tiki.png",
  tlx: "tlx.jpg",
  wahana: "wahana.png",
}

export function defaultCourierLogoUrl(code: string | null | undefined): string {
  if (!code) return ""
  const normalized = code.trim().toLowerCase().replace(/[\s-]+/g, "_")
  const file = COURIER_LOGO_FILES[normalized]
  return file ? storefrontAssetUrl(`courier/${file}`) : ""
}

/** Logo bawaan metode pembayaran di Garage (`storefront-assets/payment/`). */
export const PAYMENT_LOGO_FILES: Record<string, string> = {
  qris: "qris.svg",
  va_bca: "bca.svg",
  bca: "bca.svg",
  va_mandiri: "mandiri.svg",
  mandiri: "mandiri.svg",
  va_bni: "bni.svg",
  bni: "bni.svg",
  va_bri: "bri.svg",
  bri: "bri.svg",
  va_permata: "permata.svg",
  permata: "permata.svg",
  va_cimb: "cimb-niaga.svg",
  cimb: "cimb-niaga.svg",
  cimb_niaga: "cimb-niaga.svg",
  va_bsi: "bsi.svg",
  bsi: "bsi.svg",
  va_danamon: "danamon.svg",
  danamon: "danamon.svg",
  va_seabank: "seabank.svg",
  seabank: "seabank.svg",
  va_saqu: "bank-saqu.svg",
  bank_saqu: "bank-saqu.svg",
  saqu: "bank-saqu.svg",
  va_other: "other.svg",
  other: "other.svg",
  gopay: "gopay.svg",
  shopeepay: "shopeepay.svg",
  shopee: "shopeepay.svg",
  dana: "dana.svg",
  ovo: "ovo.svg",
  gopay_later: "gopay-later.svg",
  shopee_paylater: "shopee-paylater.svg",
  spaylater: "shopee-paylater.svg",
}

export function defaultPaymentLogoUrl(code: string | null | undefined): string {
  if (!code) return ""
  const normalized = code.trim().toLowerCase().replace(/[\s-]+/g, "_")
  const file = PAYMENT_LOGO_FILES[normalized]
  return file ? storefrontAssetUrl(`payment/${file}`) : ""
}

export const DEFAULT_STORE_CONFIG: StoreConfigPayload = {
  paymentMethods: [
    { id: "pay-qris", code: "qris", label: "QRIS", is_active: true, sort_order: 1 },
    { id: "pay-bca", code: "va_bca", label: "BCA", is_active: true, sort_order: 2 },
    { id: "pay-mandiri", code: "va_mandiri", label: "Mandiri", is_active: true, sort_order: 3 },
    { id: "pay-bri", code: "va_bri", label: "BRI", is_active: true, sort_order: 4 },
    { id: "pay-bni", code: "va_bni", label: "BNI", is_active: true, sort_order: 5 },
    { id: "pay-gopay", code: "gopay", label: "GoPay", is_active: true, sort_order: 6 },
    { id: "pay-ovo", code: "ovo", label: "OVO", is_active: true, sort_order: 7 },
    { id: "pay-visa-mc", code: "cc", label: "Visa/MC", is_active: true, sort_order: 8 },
  ],
  shippingPartners: [
    { id: "ship-gojek", code: "gojek", label: "Gojek", is_active: true, sort_order: 1 },
    { id: "ship-grab", code: "grab", label: "Grab", is_active: true, sort_order: 2 },
    { id: "ship-jne", code: "jne", label: "JNE", is_active: true, sort_order: 3 },
    { id: "ship-sicepat", code: "sicepat", label: "SiCepat", is_active: true, sort_order: 4 },
    { id: "ship-paxel", code: "paxel", label: "Paxel", is_active: true, sort_order: 5 },
  ],
  marketplaces: [
    {
      id: "mp-tokopedia",
      code: "tokopedia",
      name: "Tokopedia",
      icon_url: storefrontAssetUrl("mp-tokopedia.png"),
      url: "https://www.tokopedia.com/interdispo",
      is_active: true,
      sort_order: 1,
    },
    {
      id: "mp-shopee",
      code: "shopee",
      name: "Shopee",
      icon_url: storefrontAssetUrl("mp-shopee.png"),
      url: "https://shopee.co.id/interdispo",
      is_active: true,
      sort_order: 2,
    },
    {
      id: "mp-tiktok-shop",
      code: "tiktok_shop",
      name: "TikTok Shop",
      icon_url: storefrontAssetUrl("mp-tiktok-shop.png"),
      url: "https://shop.tiktok.com",
      is_active: true,
      sort_order: 3,
    },
  ],
}

function sortByOrder<T extends { sort_order?: number }>(items: unknown, activeOnly: boolean): T[] {
  if (!Array.isArray(items)) return []
  return (items as T[])
    .filter((item) => Boolean(item) && (!activeOnly || (item as { is_active?: boolean }).is_active === true))
    .map((item) => ({ ...item }))
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
}

function normalizeListConfig(raw: unknown, activeOnly: boolean): StoreConfigPayload {
  const src = raw && typeof raw === "object" ? (raw as Partial<StoreConfigPayload>) : DEFAULT_STORE_CONFIG
  const paymentMethods = sortByOrder<StoreBadgeConfigItem>(src.paymentMethods, activeOnly).map((item) => {
    const iconUrl = item.icon_url?.trim() || defaultPaymentLogoUrl(item.code)
    return iconUrl ? { ...item, icon_url: iconUrl } : item
  })
  const shippingPartners = sortByOrder<StoreBadgeConfigItem>(src.shippingPartners, activeOnly).map((item) => {
    const iconUrl = item.icon_url?.trim() || defaultCourierLogoUrl(item.code)
    return iconUrl ? { ...item, icon_url: iconUrl } : item
  })
  return {
    paymentMethods,
    shippingPartners,
    marketplaces: sortByOrder<StoreMarketplaceConfigItem>(src.marketplaces, activeOnly),
  }
}

/** Filters active items (`is_active === true`) and sorts each list by `sort_order` ascending. */
export function normalizeStoreConfig(raw: unknown): StoreConfigPayload {
  return normalizeListConfig(raw, true)
}

async function readStoreConfigRaw(): Promise<unknown> {
  await ensureCmsSeeded()
  const pool = getPgPool()
  await pool.query(
    `INSERT INTO interdispo_cms_sections (section_key, payload, updated_by)
     VALUES ($1, $2::jsonb, 'system-seed')
     ON CONFLICT (section_key) DO NOTHING`,
    [STORE_CONFIG_SECTION_KEY, JSON.stringify(DEFAULT_STORE_CONFIG)]
  )
  const res = await pool.query<{ payload: unknown }>(
    `SELECT payload FROM interdispo_cms_sections WHERE section_key = $1`,
    [STORE_CONFIG_SECTION_KEY]
  )
  return res.rows[0]?.payload ?? DEFAULT_STORE_CONFIG
}

/**
 * Reads `section_key = 'store_config'` from `interdispo_cms_sections`, auto-seeding the
 * default baseline idempotently (`ON CONFLICT DO NOTHING`) without altering 7-section CMS overview.
 */
export async function getPublicStoreConfig(): Promise<StoreConfigPayload> {
  try {
    return normalizeStoreConfig(await readStoreConfigRaw())
  } catch (err) {
    console.warn(`[cms] Failed to read "${STORE_CONFIG_SECTION_KEY}", using default:`, (err as Error).message)
    return normalizeStoreConfig(DEFAULT_STORE_CONFIG)
  }
}

/** Reads full `store_config` (including `is_active: false` entries) for Admin editing. */
export async function getAdminStoreConfig(): Promise<StoreConfigPayload> {
  try {
    return normalizeListConfig(await readStoreConfigRaw(), false)
  } catch (err) {
    console.warn(`[cms] Failed to read admin "${STORE_CONFIG_SECTION_KEY}", using default:`, (err as Error).message)
    return normalizeListConfig(DEFAULT_STORE_CONFIG, false)
  }
}

/** Validates and persists `store_config` (`paymentMethods`, `shippingPartners`, `marketplaces`). */
export async function updateStoreConfig(
  payload: StoreConfigPayload,
  actorEmail: string | null
): Promise<StoreConfigPayload> {
  const validated = validateStoreConfigPayload(payload)
  if (!validated.success) {
    throw new CmsStoreError(
      400,
      "CMS_VALIDATION_FAILED",
      validated.issues.map((i) => (i.path ? `${i.path}: ${i.message}` : i.message)).join("; ")
    )
  }
  await ensureCmsSeeded()
  const res = await getPgPool().query<{ payload: unknown }>(
    `INSERT INTO interdispo_cms_sections (section_key, payload, updated_by, updated_at)
     VALUES ($1, $2::jsonb, $3, NOW())
     ON CONFLICT (section_key)
     DO UPDATE SET payload = EXCLUDED.payload, updated_by = EXCLUDED.updated_by, updated_at = NOW()
     RETURNING payload`,
    [STORE_CONFIG_SECTION_KEY, JSON.stringify(validated.data), actorEmail]
  )
  return normalizeListConfig(res.rows[0]?.payload ?? validated.data, false)
}
