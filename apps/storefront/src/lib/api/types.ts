import type {
  BiteshipRateOption,
  CheckoutCompleteResponse,
  PaymentAttemptStatus,
  PaymentChannel,
  PaymentChargeResponse,
  PaymentInstruction,
} from "@interdispo/shared-types"
import type { Category, Product, ProductVariant } from "@/lib/data/types"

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
  imgAlt: string
}

export interface TrustPillarData {
  id: string
  title: string
  description: string
  iconName: string
  iconBg: string
  iconColor: string
}

export interface ShowcaseConfigData {
  id: string
  sectionTitle: string
  kiker: string
  bannerTitle: string
  bannerImage: string
  categorySlug: string
  variant: "blue" | "teal" | "navy"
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
  trustPillars: TrustPillarData[]
  categories: Category[]
  deals: Product[]
  bestSellers: Product[]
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

export interface ProductQueryOptions {
  categorySlug?: string
  search?: string
  akdOnly?: boolean
  inStockOnly?: boolean
  sort?: "popular" | "price-asc" | "price-desc" | "discount"
  limit?: number
}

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
