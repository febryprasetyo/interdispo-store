import { z } from "zod"
import type {
  CmsArticleUpsertPayload,
  CmsSectionConfigMap,
  CmsSectionKey,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { isValidShowcaseFilterOverride } from "./showcase-filter-url"

const UNSAFE_SCHEME = /^\s*(javascript|vbscript|data|file):/i

/** Accepts site-relative paths ("/x", not "//x") and absolute http(s) URLs only. */
export function isSafeHref(value: string): boolean {
  const v = value.trim()
  if (!v || UNSAFE_SCHEME.test(v)) return false
  if (v.startsWith("/")) return !v.startsWith("//") && !v.startsWith("/\\")
  return /^https?:\/\/[^\s]+$/i.test(v)
}

/** Strips non-digits and converts local (0...) or bare (8...) numbers to the 62 prefix. */
export function normalizeWhatsAppDigits(raw: string): string {
  const digits = String(raw ?? "").replace(/\D/g, "")
  if (digits.startsWith("62")) return digits
  if (digits.startsWith("0")) return `62${digits.slice(1)}`
  if (digits.startsWith("8")) return `62${digits}`
  return digits
}

const text = (max: number) => z.string().trim().max(max)
const requiredText = (max: number) => z.string().trim().min(1).max(max)

export const safeHrefSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeHref, { message: "URL harus diawali '/' atau http(s):// yang aman" })

const optionalHrefSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || isSafeHref(v), { message: "URL tidak aman" })

const nullableHrefSchema = z
  .union([z.string(), z.null()])
  .transform((v) => (v === null || v.trim() === "" ? null : v.trim()))
  .refine((v) => v === null || isSafeHref(v), { message: "URL tidak aman" })

export const hexColorSchema = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Warna harus hex 6 digit")
export const slugSchema = z
  .string()
  .trim()
  .min(3)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung")

/** Tailwind utility tokens (e.g. "bg-brand-tint", "text-[#048987]"). */
const classTokenSchema = z.string().trim().max(80).regex(/^[a-zA-Z0-9\-\[\]#:/._ ]*$/, "Kelas warna tidak valid")
const iconNameSchema = z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9]+$/, "Nama ikon tidak valid")
const idSchema = z.string().trim().min(1).max(80)
const sortOrderSchema = z.number().int().min(0).max(1000)
const optionalHexSchema = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : null))
  .refine((v) => v === null || /^#[0-9a-fA-F]{6}$/.test(v), "Warna harus hex 6 digit")
const isoDateSchema = z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Tanggal ISO-8601 tidak valid")

const topUtilityBarSchema = z.object({
  enabled: z.boolean(),
  items: z
    .array(
      z.object({
        id: idSchema,
        iconName: iconNameSchema,
        iconColorClass: classTokenSchema,
        text: requiredText(120),
        href: nullableHrefSchema,
        visibility: z.enum(["always", "md", "lg"]),
        isActive: z.boolean(),
        sortOrder: sortOrderSchema,
      })
    )
    .max(6),
  statusPill: z.object({
    enabled: z.boolean(),
    label: text(60),
    showPulse: z.boolean(),
    dotColor: hexColorSchema,
  }),
})

const heroSliderSchema = z.object({
  autoplayMs: z.number().int().min(2000).max(30000),
  slides: z
    .array(
      z.object({
        id: idSchema,
        bgColor: hexColorSchema,
        dark: z.boolean(),
        pill: text(80),
        title: requiredText(140),
        desc: text(300),
        cta1Label: text(40),
        cta1Href: optionalHrefSchema,
        cta2Label: text(40),
        cta2Href: optionalHrefSchema,
        imgSrc: safeHrefSchema,
        imgMobileSrc: optionalHrefSchema.optional().default(""),
        imgAlt: text(160),
        isActive: z.boolean(),
        sortOrder: sortOrderSchema,
      })
    )
    .min(1)
    .max(8),
})

const trustPillarsSchema = z.object({
  items: z
    .array(
      z.object({
        id: idSchema,
        title: requiredText(60),
        description: text(160),
        iconName: iconNameSchema,
        iconBg: classTokenSchema,
        iconColor: classTokenSchema,
        href: nullableHrefSchema.optional(),
        isActive: z.boolean(),
        sortOrder: sortOrderSchema,
      })
    )
    .max(8),
})

const featuredCategoriesSchema = z.object({
  heading: requiredText(80),
  ctaLabel: text(40),
  ctaHref: safeHrefSchema,
  items: z
    .array(
      z.object({
        id: idSchema,
        categorySlug: z.string().trim().min(1).max(120),
        labelOverride: z
          .union([z.string(), z.null()])
          .transform((v) => (v === null || v.trim() === "" ? null : v.trim().slice(0, 60))),
        iconName: iconNameSchema,
        isActive: z.boolean(),
        sortOrder: sortOrderSchema,
      })
    )
    .max(12),
})

const bestDealsSchema = z
  .object({
    enabled: z.boolean(),
    badgeLabel: text(30),
    heading: requiredText(80),
    ctaLabel: text(40),
    ctaHref: safeHrefSchema,
    selectionMode: z.enum(["manual", "auto_discount"]),
    productIds: z.array(idSchema).max(5),
    maxItems: z.number().int().min(1).max(5),
    countdownMode: z.enum(["daily_midnight", "fixed_deadline", "hidden"]),
    countdownEndAt: z.union([isoDateSchema, z.null()]),
    expiredBehavior: z.enum(["hide_section", "hide_timer"]),
  })
  .superRefine((val, ctx) => {
    if (val.countdownMode === "fixed_deadline" && !val.countdownEndAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["countdownEndAt"],
        message: "Batas waktu wajib diisi untuk mode fixed_deadline",
      })
    }
  })

const showcaseFilterParamsSchema = z
  .union([
    z.object({
      sort: z.union([z.enum(["popular", "discount", "price-asc", "price-desc"]), z.null()]).optional(),
      izin: z.union([z.enum(["akd", "akl"]), z.null()]).optional(),
      inStock: z.union([z.boolean(), z.null()]).optional(),
      q: z
        .union([z.string(), z.null()])
        .optional()
        .transform((v) => (v && v.trim() ? v.trim().slice(0, 80) : null)),
    }),
    z.null(),
  ])
  .optional()

const categoryShowcasesSchema = z.object({
  items: z
    .array(
      z.object({
        id: idSchema,
        sectionTitle: requiredText(100),
        kiker: text(40),
        bannerTitle: requiredText(60),
        bannerImage: safeHrefSchema,
        categorySlug: z.string().trim().min(1).max(120),
        variant: z.enum(["blue", "teal", "navy"]),
        selectionMode: z.enum(["manual", "auto_category"]),
        productIds: z.array(idSchema).max(4),
        sourceCategories: z
          .array(z.object({ slug: z.string().trim().min(1).max(120), limit: z.number().int().min(1).max(4) }))
          .max(4),
        kikerColor: optionalHexSchema,
        titleColor: optionalHexSchema,
        buttonBgColor: optionalHexSchema,
        buttonTextColor: optionalHexSchema,
        ctaLabel: z
          .union([z.string(), z.null()])
          .optional()
          .transform((v) => (v && v.trim() ? v.trim() : null))
          .refine((v) => v === null || v.length <= 30, "Teks tombol maksimal 30 karakter"),
        filterParams: showcaseFilterParamsSchema,
        filterUrlOverride: z
          .union([z.string(), z.null()])
          .optional()
          .transform((v) => (v && v.trim() ? v.trim() : null))
          .refine(
            (v) => v === null || (v.length <= 300 && isValidShowcaseFilterOverride(v)),
            "Tautan harus diawali /katalog (contoh: /katalog?kategori=masker&sort=discount)"
          ),
        isActive: z.boolean(),
        sortOrder: sortOrderSchema,
      })
    )
    .max(6),
})

const ctaSchema = z.object({ label: requiredText(60), href: safeHrefSchema })

const storeLocationSchema = z.object({
  header: z.object({ badge: text(80), title: requiredText(120), description: text(400) }),
  warehouseCard: z.object({
    title: requiredText(100),
    subtitle: text(100),
    locationName: requiredText(100),
    address: requiredText(400),
    sameDayHeading: text(100),
    sameDayRules: z
      .array(
        z.object({
          id: idSchema,
          courierLabel: requiredText(80),
          prefixText: text(80),
          cutoffTime: requiredText(30),
          suffixText: text(80),
        })
      )
      .max(6),
    primaryCta: ctaSchema,
    secondaryCta: ctaSchema,
  }),
  csCard: z.object({
    title: requiredText(100),
    subtitle: text(160),
    schedules: z
      .array(z.object({ id: idSchema, dayLabel: requiredText(40), hoursLabel: requiredText(40), isClosed: z.boolean() }))
      .max(7),
    whatsappDisplay: requiredText(30),
    whatsappNumber: z
      .string()
      .transform(normalizeWhatsAppDigits)
      .refine((v) => /^62\d{8,13}$/.test(v), "Nomor WhatsApp tidak valid"),
    whatsappPrefillMessage: text(300),
    email: z.string().trim().email().max(120),
    ctaLabel: requiredText(60),
    compactHoursSummary: requiredText(120),
  }),
  guaranteesSection: z.object({
    heading: requiredText(100),
    subheading: text(200),
    items: z
      .array(
        z.object({
          id: idSchema,
          title: requiredText(80),
          description: text(240),
          iconName: iconNameSchema,
          sortOrder: sortOrderSchema,
        })
      )
      .max(8),
  }),
  faqSection: z
    .object({
      heading: text(120),
      items: z.array(z.object({ id: idSchema, question: requiredText(200), answer: requiredText(1000) })).max(15),
    })
    .default({ heading: "Pertanyaan Umum", items: [] }),
})

const SECTION_SCHEMAS: Record<CmsSectionKey, z.ZodTypeAny> = {
  top_utility_bar: topUtilityBarSchema,
  hero_slider: heroSliderSchema,
  trust_pillars: trustPillarsSchema,
  featured_categories: featuredCategoriesSchema,
  best_deals: bestDealsSchema,
  category_showcases: categoryShowcasesSchema,
  store_location: storeLocationSchema,
}

export const articleUpsertSchema = z.object({
  slug: slugSchema,
  title: requiredText(200),
  tag: requiredText(40),
  tagColor: hexColorSchema,
  coverImage: safeHrefSchema,
  excerpt: requiredText(400),
  contentMarkdown: z.string().max(50000),
  contentHtml: z
    .string()
    .max(200000)
    .refine((v) => !/<\s*(script|iframe|object|embed|style)\b/i.test(v), "Konten mengandung tag yang tidak diizinkan")
    .optional(),
  readTimeMinutes: z.number().int().min(1).max(120),
  externalHref: nullableHrefSchema.optional(),
  relatedProductIds: z.array(idSchema).max(8),
  status: z.enum(["draft", "published"]),
  isFeatured: z.boolean(),
  sortOrder: sortOrderSchema,
  publishedAt: z.union([isoDateSchema, z.null()]).optional(),
  authorName: requiredText(80),
  seoTitle: z.union([text(160), z.null()]).optional(),
  seoDescription: z.union([text(320), z.null()]).optional(),
})

export const articlePatchSchema = articleUpsertSchema.partial()

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; issues: Array<{ path: string; message: string }> }

function toResult<T>(parsed: z.SafeParseReturnType<unknown, unknown>): ValidationResult<T> {
  if (parsed.success) return { success: true, data: parsed.data as T }
  return {
    success: false,
    issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  }
}

export function isCmsSectionKey(value: unknown): value is CmsSectionKey {
  return typeof value === "string" && value in SECTION_SCHEMAS
}

export function validateSectionPayload<K extends CmsSectionKey>(
  key: K,
  raw: unknown
): ValidationResult<CmsSectionConfigMap[K]> {
  return toResult<CmsSectionConfigMap[K]>(SECTION_SCHEMAS[key].safeParse(raw))
}

export function validateArticleUpsertPayload(
  raw: unknown,
  partial = false
): ValidationResult<CmsArticleUpsertPayload> {
  const schema = partial ? articlePatchSchema : articleUpsertSchema
  return toResult<CmsArticleUpsertPayload>(schema.safeParse(raw))
}
