import type {
  BiteshipRateOption,
  CheckoutCompleteResponse,
  PaymentAttemptStatus,
  PaymentChannel,
  PaymentChargeResponse,
  PaymentInstruction,
} from "@interdispo/shared-types"
import type {
  BestDealsConfig,
  BestSellersConfig,
  ProductDetailResponse,
  ProductListResponse,
  ProductQueryParams,
  CmsArticleRecord,
  CmsShellPayload,
  EdukasiSettingsConfig,
  PaymentChannelConfig,
  StaticPageRecord,
  StoreBrandingConfig,
  StoreBrandingPoliciesConfig,
  StoreBusinessRulesConfig,
  StoreLocationConfig,
  StoreNavLinkItem,
  StorePoliciesConfig,
  StoreSettingsPublicPayload,
  TopUtilityBarConfig,
} from "@interdispo/shared-types"
import type { Category, Product, ProductVariant } from "@/lib/data/types"

export type {
  BestDealsConfig,
  BestSellersConfig,
  ProductDetailResponse,
  ProductListResponse,
  ProductQueryParams,
  CmsArticleRecord,
  CmsShellPayload,
  EdukasiSettingsConfig,
  PaymentChannelConfig,
  StaticPageRecord,
  StoreBrandingConfig,
  StoreBrandingPoliciesConfig,
  StoreBusinessRulesConfig,
  StoreLocationConfig,
  StoreNavLinkItem,
  StorePoliciesConfig,
  StoreSettingsPublicPayload,
  TopUtilityBarConfig,
}
export type CmsContactInfo = StoreLocationConfig["csCard"]

export interface CmsArticleListPayload {
  items: CmsArticleRecord[]
  count: number
  tags: string[]
}

export interface CmsArticleDetailPayload {
  article: CmsArticleRecord
  relatedProducts: Product[]
  relatedArticles: CmsArticleRecord[]
}

export interface FeaturedCategoriesMeta {
  heading: string
  ctaLabel: string
  ctaHref: string
}

export type {
  BiteshipRateOption,
  Category,
  CheckoutCompleteResponse,
  PaymentAttemptStatus,
  PaymentChannel,
  PaymentChargeResponse,
  PaymentInstruction,
  Product,
  ProductVariant,
}

export interface HeroSlideData {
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
  imgSrc: string
  /** Optional 2:1 mobile banner; empty/undefined = reuse `imgSrc`. */
  imgMobileSrc?: string
  imgAlt: string
}

export interface TrustPillarData {
  id: string
  title: string
  description: string
  iconName: string
  iconBg: string
  iconColor: string
  /** Optional link; unset = card is not clickable. */
  href?: string | null
}

export interface ShowcaseConfigData {
  id: string
  sectionTitle: string
  kiker: string
  bannerTitle: string
  bannerImage: string
  categorySlug: string
  variant: "blue" | "teal" | "navy"
  kikerColor?: string | null
  titleColor?: string | null
  buttonBgColor?: string | null
  buttonTextColor?: string | null
  /** Banner button text from CMS; unset = "LIHAT PRODUK". */
  ctaLabel?: string | null
  /** Resolved `/katalog...` link from CMS; unset = `/katalog/<slug>` (legacy `?kategori=` links redirect). */
  filterUrl?: string | null
  products: Product[]
}

export interface HealthTipData {
  id: string
  img: string
  tag: string
  col: string
  dt: string
  title: string
  excerpt: string
  href: string
  slug?: string
  externalHref?: string | null
}

export interface MarketplaceLinkData {
  name: string
  href: string
  bgClass: string
  badge: string
}

export interface HomepageFooterData {
  paymentChannels: string[]
  courierChannels: string[]
  marketplaces: MarketplaceLinkData[]
}

export interface HomepagePayload {
  heroSlides: HeroSlideData[]
  heroAutoplayMs: number
  trustPillars: TrustPillarData[]
  categories: Category[]
  featuredCategoriesMeta: FeaturedCategoriesMeta
  bestDealsConfig: BestDealsConfig
  deals: Product[]
  bestSellersConfig?: BestSellersConfig
  bestSellers: Product[]
  edukasiSettings?: EdukasiSettingsConfig
  showcases: ShowcaseConfigData[]
  healthTips: HealthTipData[]
  footer: HomepageFooterData
}

export interface BiteshipAreaOption {
  id: string
  label: string
  city: string
  district: string
  postalCode: string
  instantAvailable: boolean
  province?: string
  /** Kelurahan/desa dari direktori wilayah lokal. */
  village?: string
  zoneMultiplier?: number
  latitude?: number
  longitude?: number
}

export interface TrackOrderTimelineStep {
  title: string
  subtitle: string
  timestamp: string
  status: "completed" | "current" | "upcoming"
}

export interface TrackedOrderItem {
  title: string
  sku: string
  qty: number
  subtotal: number
}

export interface TrackedOrderResponse {
  displayId: string
  customerName: string
  courierName: string
  serviceName: string
  waybillId: string | null
  grossAmount: number
  shippingAddress: string
  statusLabel: string
  statusTone: "warning" | "info" | "success" | "danger"
  isUnpaid: boolean
  paymentUrl?: string
  items: TrackedOrderItem[]
  timeline: TrackOrderTimelineStep[]
}

/** Catalog query options (shared contract with the backend `/store/interdispo/products`). */
export type ProductQueryOptions = ProductQueryParams

export interface ShippingRatesPayload {
  areaId: string
  subtotal: number
  weightGrams?: number
}

export interface CheckoutCompletePayload {
  cart_id: string
  shipping_insurance: boolean
  accepted_terms: true
  subtotal: number
  shipping_fee: number
  insurance_fee: number
}

export interface ChargePaymentPayload {
  channel: PaymentChannel
  gross_amount: number
  attempt_no: number
}

export interface TrackOrderPayload {
  displayId: string
  contact?: string
}

export interface StoreBadgeConfigItem {
  id: string
  code: string
  label: string
  icon_url?: string
  is_active: boolean
  sort_order: number
}

export interface StoreMarketplaceConfigItem {
  id: string
  code: string
  name: string
  icon_url: string
  url: string
  is_active: boolean
  sort_order: number
}

export interface StoreConfigResponse {
  paymentMethods: StoreBadgeConfigItem[]
  shippingPartners: StoreBadgeConfigItem[]
  marketplaces: StoreMarketplaceConfigItem[]
}

// Medusa Promotions / Vouchers API schema
export interface MedusaPromotionApplicationMethod {
  type: "fixed" | "percentage" | "shipping"
  value: number
  target_type: "order" | "shipping" | "items"
  min_subtotal?: number
}

export interface MedusaPromotion {
  id: string
  code: string
  type: "standard" | "buyget"
  title: string
  description?: string
  application_method: MedusaPromotionApplicationMethod
  is_active: boolean
}

export interface ValidatePromotionPayload {
  code: string
  subtotal: number
  shipping_fee?: number
  cart_id?: string
}

export interface ValidatePromotionResponse {
  is_valid: boolean
  message?: string
  promotion?: MedusaPromotion
  discount_amount: number
}
