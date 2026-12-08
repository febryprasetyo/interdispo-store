import { z } from "zod"
import type {
  BestSellersConfig,
  EdukasiSettingsConfig,
  StaticPageUpsertPayload,
  StoreBrandingPoliciesConfig,
  StoreConfigPayload,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { safeHrefSchema, slugSchema, type ValidationResult } from "./validators"

const text = (max: number) => z.string().trim().max(max)
const requiredText = (max: number) => z.string().trim().min(1).max(max)
const idSchema = z.string().trim().min(1).max(80)
const codeSchema = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9_-]+$/i, "Kode hanya huruf, angka, '-' dan '_'")
const sortOrderSchema = z.number().int().min(0).max(1000)

const nullableText = (max: number) =>
  z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => (v === undefined || v === null || v.trim() === "" ? null : v.trim().slice(0, max)))

const navLinkSchema = z.object({
  id: idSchema,
  label: requiredText(80),
  href: safeHrefSchema,
  isActive: z.boolean(),
  sortOrder: sortOrderSchema,
  badge: nullableText(30),
  openInNewTab: z.boolean().optional(),
})

export const storeBrandingPoliciesSchema = z.object({
  branding: z.object({
    storeName: requiredText(80),
    logoUrl: safeHrefSchema,
    logoAlt: requiredText(80),
    footerTagline: requiredText(400),
    copyrightText: requiredText(160),
    defaultSeoTitle: requiredText(160),
    defaultSeoDescription: requiredText(320),
  }),
  headerNavLinks: z.array(navLinkSchema).max(15),
  footerServiceLinks: z.array(navLinkSchema).max(15),
  footerInfoLinks: z.array(navLinkSchema).max(15),
  businessRules: z.object({
    freeShippingThreshold: z.number().int().min(0).max(100_000_000),
    shippingInsuranceFee: z.number().int().min(0).max(10_000_000),
    lowStockThreshold: z.number().int().min(1).max(1000),
    returnClaimWindowHours: z.number().int().min(1).max(720),
    loyalty: z
      .object({
        pointsEnabled: z.boolean(),
        earnRupiahPerPoint: z.number().int().min(100).max(10_000_000),
        pointValueRupiah: z.number().int().min(1).max(1_000_000),
        minRedeemPoints: z.number().int().min(1).max(1_000_000),
        maxRedeemPercent: z.number().int().min(1).max(100),
        expiryMonths: z.number().int().min(0).max(120),
      })
      .optional(),
  }),
  policies: z.object({
    pdpShippingSummary: requiredText(240),
    pdpWhatsappTemplate: requiredText(800),
    defaultStorageGuide: requiredText(600),
    medicalSafetyNotice: requiredText(600),
    unboxingPolicyTitle: requiredText(160),
    unboxingPolicyBody: requiredText(800),
    unboxingPolicyPoints: z.array(requiredText(300)).min(1).max(8),
    checkoutTermsLabel: requiredText(240),
    checkoutTermsDescription: requiredText(600),
    returnReviewSla: requiredText(80),
    returnReasons: z.array(requiredText(160)).min(1).max(12),
    cartFreeShippingUnlockedText: requiredText(200),
    cartEmptyDescription: requiredText(300),
    pdpGuaranteeSummary: requiredText(240),
    shippingInsuranceTitle: requiredText(120),
    shippingInsuranceDescription: requiredText(300),
    instantCourierPinpointHint: requiredText(300),
    orderPaidStatusNote: requiredText(160),
    loyaltyPointsLabel: requiredText(60),
  }),
})

export const bestSellersSchema = z.object({
  enabled: z.boolean(),
  heading: requiredText(100),
  subheading: text(200),
  ctaLabel: text(60),
  ctaHref: safeHrefSchema,
  selectionMode: z.enum(["auto_popular", "manual"]),
  productIds: z.array(idSchema).max(20),
  maxItems: z.number().int().min(1).max(20),
})

export const edukasiSettingsSchema = z.object({
  homepageHeading: requiredText(120),
  homepageCtaLabel: requiredText(60),
  pageBadge: requiredText(80),
  pageTitle: requiredText(120),
  pageDescription: requiredText(400),
  seoTitle: requiredText(160),
  seoDescription: requiredText(320),
})

const badgeItemSchema = z.object({
  id: idSchema,
  code: codeSchema,
  label: requiredText(60),
  icon_url: safeHrefSchema.optional(),
  is_active: z.boolean(),
  sort_order: sortOrderSchema,
})

const marketplaceItemSchema = z.object({
  id: idSchema,
  code: codeSchema,
  name: requiredText(60),
  icon_url: safeHrefSchema,
  url: safeHrefSchema,
  is_active: z.boolean(),
  sort_order: sortOrderSchema,
})

export const storeConfigSchema = z.object({
  paymentMethods: z.array(badgeItemSchema).max(20),
  shippingPartners: z.array(badgeItemSchema).max(30),
  marketplaces: z.array(marketplaceItemSchema).max(20),
})

export const staticPageUpsertSchema = z.object({
  slug: slugSchema,
  title: requiredText(200),
  badge: nullableText(60),
  contentHtml: z
    .string()
    .max(200000)
    .refine(
      (v) => !/<\s*(script|iframe|object|embed|style)\b/i.test(v),
      "Konten mengandung tag yang tidak diizinkan"
    ),
  seoTitle: nullableText(160),
  seoDescription: nullableText(320),
  status: z.enum(["draft", "published"]),
})

export const staticPagePatchSchema = staticPageUpsertSchema.partial()

function toValidationResult<T>(parsed: z.SafeParseReturnType<unknown, unknown>): ValidationResult<T> {
  if (parsed.success) return { success: true, data: parsed.data as T }
  return {
    success: false,
    issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  }
}

export function validateStoreBrandingPolicies(raw: unknown): ValidationResult<StoreBrandingPoliciesConfig> {
  return toValidationResult<StoreBrandingPoliciesConfig>(storeBrandingPoliciesSchema.safeParse(raw))
}

export function validateBestSellers(raw: unknown): ValidationResult<BestSellersConfig> {
  return toValidationResult<BestSellersConfig>(bestSellersSchema.safeParse(raw))
}

export function validateEdukasiSettings(raw: unknown): ValidationResult<EdukasiSettingsConfig> {
  return toValidationResult<EdukasiSettingsConfig>(edukasiSettingsSchema.safeParse(raw))
}

export function validateStoreConfigPayload(raw: unknown): ValidationResult<StoreConfigPayload> {
  return toValidationResult<StoreConfigPayload>(storeConfigSchema.safeParse(raw))
}

export function validateStaticPageUpsert(
  raw: unknown,
  partial = false
): ValidationResult<StaticPageUpsertPayload> {
  const schema = partial ? staticPagePatchSchema : staticPageUpsertSchema
  return toValidationResult<StaticPageUpsertPayload>(schema.safeParse(raw))
}

export interface StoreSettingsPutSubset {
  storeBrandingPolicies?: StoreBrandingPoliciesConfig
  storeConfig?: StoreConfigPayload
  bestSellers?: BestSellersConfig
  edukasiSettings?: EdukasiSettingsConfig
}

export function validateStoreSettingsPutPayload(raw: unknown): ValidationResult<StoreSettingsPutSubset> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { success: false, issues: [{ path: "", message: "Body harus berupa objek JSON." }] }
  }
  const body = raw as Record<string, unknown>
  const out: StoreSettingsPutSubset = {}
  const issues: Array<{ path: string; message: string }> = []

  const check = <T>(
    key: keyof StoreSettingsPutSubset,
    validator: (v: unknown) => ValidationResult<T>
  ) => {
    if (body[key] === undefined) return
    const res = validator(body[key])
    if (res.success) {
      ;(out as Record<string, unknown>)[key] = res.data
    } else {
      for (const issue of res.issues) {
        issues.push({
          path: issue.path ? `${key}.${issue.path}` : key,
          message: issue.message,
        })
      }
    }
  }

  check("storeBrandingPolicies", validateStoreBrandingPolicies)
  check("storeConfig", validateStoreConfigPayload)
  check("bestSellers", validateBestSellers)
  check("edukasiSettings", validateEdukasiSettings)

  if (Object.keys(out).length === 0 && issues.length === 0) {
    issues.push({
      path: "",
      message: "Minimal satu bagian pengaturan toko harus dikirimkan.",
    })
  }

  return issues.length > 0 ? { success: false, issues } : { success: true, data: out }
}
