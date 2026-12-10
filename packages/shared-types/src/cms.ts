/**
 * Storefront CMS shared contracts (Admin UI, Backend API, Storefront).
 * Hydrated storefront payloads (Category/Product) are composed in apps/storefront.
 */
import type {
  StoreBrandingConfig,
  StoreBusinessRulesConfig,
  StoreNavLinkItem,
} from "./unification.js"

export const CMS_SECTION_KEYS = [
  "top_utility_bar",
  "hero_slider",
  "trust_pillars",
  "featured_categories",
  "best_deals",
  "category_showcases",
  "store_location",
] as const

export type CmsSectionKey = (typeof CMS_SECTION_KEYS)[number]

export type UtilityVisibility = "always" | "md" | "lg"

export interface TopUtilityBarItem {
  id: string
  iconName: string
  iconColorClass: string
  text: string
  href: string | null
  visibility: UtilityVisibility
  isActive: boolean
  sortOrder: number
}

export interface TopUtilityBarConfig {
  enabled: boolean
  items: TopUtilityBarItem[]
  statusPill: {
    enabled: boolean
    label: string
    showPulse: boolean
    dotColor: string
  }
}

export interface HeroSlideConfigItem {
  id: string
  bgColor: string
  dark: boolean
  pill: string
  title: string
  desc: string
  cta1Label: string
  cta1Href: string
  cta2Label: string
  cta2Href: string
  /** Desktop/tablet full-banner image, 4:1 (2944 x 736 px). */
  imgSrc: string
  /** Optional mobile banner, 2:1 (1200 x 600 px); empty = reuse `imgSrc`. */
  imgMobileSrc?: string
  imgAlt: string
  isActive: boolean
  sortOrder: number
}

export interface HeroSliderConfig {
  autoplayMs: number
  slides: HeroSlideConfigItem[]
}

export interface TrustPillarConfigItem {
  id: string
  title: string
  description: string
  iconName: string
  iconBg: string
  iconColor: string
  /** Optional link target; null/undefined = card is not clickable (legacy behavior). */
  href?: string | null
  isActive: boolean
  sortOrder: number
}

export interface TrustPillarsConfig {
  items: TrustPillarConfigItem[]
}

export interface FeaturedCategoryConfigItem {
  id: string
  categorySlug: string
  labelOverride: string | null
  /** @deprecated Homepage icon follows the category's own icon (product_category.metadata.icon_name). */
  iconName: string
  isActive: boolean
  sortOrder: number
}

export interface FeaturedCategoriesConfig {
  heading: string
  ctaLabel: string
  ctaHref: string
  items: FeaturedCategoryConfigItem[]
}

export type BestDealsSelectionMode = "manual" | "auto_discount"
export type BestDealsCountdownMode = "daily_midnight" | "fixed_deadline" | "hidden"
export type BestDealsExpiredBehavior = "hide_section" | "hide_timer"

export interface BestDealsConfig {
  enabled: boolean
  badgeLabel: string
  heading: string
  ctaLabel: string
  ctaHref: string
  selectionMode: BestDealsSelectionMode
  productIds: string[]
  maxItems: number
  countdownMode: BestDealsCountdownMode
  countdownEndAt: string | null
  expiredBehavior: BestDealsExpiredBehavior
}

export type ShowcaseSelectionMode = "manual" | "auto_category"
export type ShowcaseVariant = "blue" | "teal" | "navy"

export interface ShowcaseSourceCategory {
  slug: string
  limit: number
}

export type ShowcaseFilterSort = "popular" | "discount" | "price-asc" | "price-desc"
export type ShowcaseFilterIzin = "akd" | "akl"

/** Extra `/katalog` query params appended after `kategori=<categorySlug>`. */
export interface ShowcaseFilterParams {
  sort?: ShowcaseFilterSort | null
  izin?: ShowcaseFilterIzin | null
  inStock?: boolean | null
  q?: string | null
}

export interface CategoryShowcaseConfigItem {
  id: string
  sectionTitle: string
  kiker: string
  bannerTitle: string
  bannerImage: string
  categorySlug: string
  variant: ShowcaseVariant
  selectionMode: ShowcaseSelectionMode
  productIds: string[]
  /** @deprecated auto_category now always uses `categorySlug` (kept for stored-data compatibility). */
  sourceCategories: ShowcaseSourceCategory[]
  /** Optional color overrides (hex); null/undefined = follow `variant` defaults. */
  kikerColor?: string | null
  titleColor?: string | null
  buttonBgColor?: string | null
  buttonTextColor?: string | null
  /** Banner button text; empty/undefined = "LIHAT PRODUK". */
  ctaLabel?: string | null
  /** Builder params for the "Lihat Semua" + banner button link. */
  filterParams?: ShowcaseFilterParams | null
  /** Manual relative `/katalog?...` link; overrides `filterParams` when set. */
  filterUrlOverride?: string | null
  isActive: boolean
  sortOrder: number
}

export interface CategoryShowcasesConfig {
  items: CategoryShowcaseConfigItem[]
}

export interface WarehouseSameDayRule {
  id: string
  courierLabel: string
  prefixText: string
  cutoffTime: string
  suffixText: string
}

export interface StoreCsScheduleRow {
  id: string
  dayLabel: string
  hoursLabel: string
  isClosed: boolean
}

export interface StoreTrustGuaranteeItem {
  id: string
  title: string
  description: string
  iconName: string
  sortOrder: number
}

export interface StoreFaqItem {
  id: string
  question: string
  answer: string
}

export interface StoreLocationConfig {
  header: {
    badge: string
    title: string
    description: string
  }
  warehouseCard: {
    title: string
    subtitle: string
    locationName: string
    address: string
    sameDayHeading: string
    sameDayRules: WarehouseSameDayRule[]
    primaryCta: { label: string; href: string }
    secondaryCta: { label: string; href: string }
  }
  csCard: {
    title: string
    subtitle: string
    schedules: StoreCsScheduleRow[]
    whatsappDisplay: string
    whatsappNumber: string
    whatsappPrefillMessage: string
    email: string
    ctaLabel: string
    compactHoursSummary: string
  }
  guaranteesSection: {
    heading: string
    subheading: string
    items: StoreTrustGuaranteeItem[]
  }
  faqSection: {
    heading: string
    items: StoreFaqItem[]
  }
}

export type CmsArticleStatus = "draft" | "published"

export interface CmsArticleRecord {
  id: string
  slug: string
  title: string
  tag: string
  tagColor: string
  coverImage: string
  excerpt: string
  /** Legacy Markdown body (used only when contentHtml is empty). */
  contentMarkdown: string
  /** Rich text body from the WYSIWYG editor (sanitized on render). */
  contentHtml: string
  readTimeMinutes: number
  externalHref: string | null
  relatedProductIds: string[]
  status: CmsArticleStatus
  isFeatured: boolean
  sortOrder: number
  publishedAt: string | null
  authorName: string
  seoTitle: string | null
  seoDescription: string | null
  createdAt: string
  updatedAt: string
}

export interface CmsArticleUpsertPayload {
  slug: string
  title: string
  tag: string
  tagColor: string
  coverImage: string
  excerpt: string
  contentMarkdown: string
  contentHtml?: string
  readTimeMinutes: number
  externalHref?: string | null
  relatedProductIds: string[]
  status: CmsArticleStatus
  isFeatured: boolean
  sortOrder: number
  publishedAt?: string | null
  authorName: string
  seoTitle?: string | null
  seoDescription?: string | null
}

export interface CmsShellPayload {
  topUtilityBar: TopUtilityBarConfig
  contact: StoreLocationConfig["csCard"]
  branding?: StoreBrandingConfig
  headerNavLinks?: StoreNavLinkItem[]
  footerServiceLinks?: StoreNavLinkItem[]
  footerInfoLinks?: StoreNavLinkItem[]
  businessRules?: StoreBusinessRulesConfig
  trustPillars?: Omit<TrustPillarConfigItem, "isActive" | "sortOrder">[]
  /** Lingkungan backend (Production / Sandbox); sandbox memunculkan banner & noindex. */
  environment?: "production" | "sandbox"
}

export interface CmsSectionSummary {
  sectionKey: CmsSectionKey
  updatedBy: string | null
  updatedAt: string
  activeCount: number
  totalCount: number
  isEnabled: boolean
}

export interface CmsOverviewResponse {
  sections: CmsSectionSummary[]
  articles: {
    total: number
    published: number
    draft: number
    featured: number
  }
}

export interface CmsSectionConfigMap {
  top_utility_bar: TopUtilityBarConfig
  hero_slider: HeroSliderConfig
  trust_pillars: TrustPillarsConfig
  featured_categories: FeaturedCategoriesConfig
  best_deals: BestDealsConfig
  category_showcases: CategoryShowcasesConfig
  store_location: StoreLocationConfig
}

export interface CmsSectionRecord<K extends CmsSectionKey = CmsSectionKey> {
  sectionKey: K
  payload: CmsSectionConfigMap[K]
  updatedBy: string | null
  updatedAt: string | null
}

export interface CmsArticleListResponse {
  items: CmsArticleRecord[]
  count: number
  tags: string[]
}

export const CMS_ICON_NAMES = [
  "ShieldCheck",
  "PackageCheck",
  "Truck",
  "Lock",
  "Clock",
  "Building2",
  "CheckCircle2",
  "Video",
  "MapPin",
  "Syringe",
  "Wind",
  "Cross",
  "Droplets",
  "FlaskConical",
  "Package",
  "HeartPulse",
  "Sparkles",
  "Phone",
] as const

export type CmsIconName = (typeof CMS_ICON_NAMES)[number]

