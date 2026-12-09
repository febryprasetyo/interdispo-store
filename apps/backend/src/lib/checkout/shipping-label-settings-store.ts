import { z } from "zod"
import { ensureCmsSeeded } from "../cms/sections-store"
import { getPgPool } from "../db"

export const SHIPPING_LABEL_SETTINGS_KEY = "shipping_label_settings"

export type ShippingLabelPaperSize = "thermal" | "a4"

export interface ShippingLabelSettings {
  showInsurance: boolean
  showInsuranceNominal: boolean
  showShippingFee: boolean
  showItemList: boolean
  showItemDescription: boolean
  showItemSku: boolean
  showSenderPhone: boolean
  showSenderAddress: boolean
  maskRecipientPhone: boolean
  maskRecipientName: boolean
  defaultPaperSize: ShippingLabelPaperSize
}

export const DEFAULT_SHIPPING_LABEL_SETTINGS: ShippingLabelSettings = {
  showInsurance: true,
  showInsuranceNominal: true,
  showShippingFee: true,
  showItemList: true,
  showItemDescription: true,
  showItemSku: true,
  showSenderPhone: true,
  showSenderAddress: true,
  maskRecipientPhone: false,
  maskRecipientName: false,
  defaultPaperSize: "thermal",
}

const shippingLabelSettingsSchema = z.object({
  showInsurance: z.boolean(),
  showInsuranceNominal: z.boolean(),
  showShippingFee: z.boolean(),
  showItemList: z.boolean(),
  showItemDescription: z.boolean(),
  showItemSku: z.boolean(),
  showSenderPhone: z.boolean(),
  showSenderAddress: z.boolean(),
  maskRecipientPhone: z.boolean(),
  maskRecipientName: z.boolean(),
  defaultPaperSize: z.enum(["thermal", "a4"]),
})

export type ShippingLabelSettingsValidationResult =
  | { success: true; data: ShippingLabelSettings }
  | { success: false; issues: Array<{ path: string; message: string }> }

export function normalizeShippingLabelSettings(raw: unknown): ShippingLabelSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_SHIPPING_LABEL_SETTINGS }
  }
  const src = raw as Partial<Record<keyof ShippingLabelSettings, unknown>>
  const pickBool = (key: keyof Omit<ShippingLabelSettings, "defaultPaperSize">): boolean =>
    typeof src[key] === "boolean"
      ? (src[key] as boolean)
      : DEFAULT_SHIPPING_LABEL_SETTINGS[key]

  const paperSize: ShippingLabelPaperSize =
    src.defaultPaperSize === "a4" || src.defaultPaperSize === "thermal"
      ? src.defaultPaperSize
      : DEFAULT_SHIPPING_LABEL_SETTINGS.defaultPaperSize

  return {
    showInsurance: pickBool("showInsurance"),
    showInsuranceNominal: pickBool("showInsuranceNominal"),
    showShippingFee: pickBool("showShippingFee"),
    showItemList: pickBool("showItemList"),
    showItemDescription: pickBool("showItemDescription"),
    showItemSku: pickBool("showItemSku"),
    showSenderPhone: pickBool("showSenderPhone"),
    showSenderAddress: pickBool("showSenderAddress"),
    maskRecipientPhone: pickBool("maskRecipientPhone"),
    maskRecipientName: pickBool("maskRecipientName"),
    defaultPaperSize: paperSize,
  }
}

export function validateShippingLabelSettingsPayload(
  raw: unknown
): ShippingLabelSettingsValidationResult {
  const unwrapped =
    raw && typeof raw === "object" && "settings" in raw && (raw as { settings?: unknown }).settings
      ? (raw as { settings: unknown }).settings
      : raw

  const parsed = shippingLabelSettingsSchema.safeParse(unwrapped)
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    }
  }
  return { success: true, data: parsed.data }
}

export async function getShippingLabelSettings(): Promise<ShippingLabelSettings> {
  try {
    await ensureCmsSeeded()
    const res = await getPgPool().query<{ payload: unknown }>(
      `SELECT payload FROM interdispo_cms_sections WHERE section_key = $1 LIMIT 1`,
      [SHIPPING_LABEL_SETTINGS_KEY]
    )
    return normalizeShippingLabelSettings(res.rows[0]?.payload)
  } catch {
    return { ...DEFAULT_SHIPPING_LABEL_SETTINGS }
  }
}

export async function saveShippingLabelSettings(
  payload: ShippingLabelSettings,
  actorEmail: string | null
): Promise<ShippingLabelSettings> {
  await ensureCmsSeeded()
  const normalized = normalizeShippingLabelSettings(payload)
  await getPgPool().query(
    `INSERT INTO interdispo_cms_sections (section_key, payload, updated_by, updated_at)
     VALUES ($1, $2::jsonb, $3, NOW())
     ON CONFLICT (section_key)
     DO UPDATE SET payload = EXCLUDED.payload, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
    [SHIPPING_LABEL_SETTINGS_KEY, JSON.stringify(normalized), actorEmail]
  )
  return normalized
}
