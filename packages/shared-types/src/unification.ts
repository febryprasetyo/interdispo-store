/**
 * Shared TypeScript contracts for Storefront Unification (SDD 2026-12-01):
 * Store Settings, Navigation, Static Pages, Payments Config, Promotions,
 * Return Claims, Admin Overview, and Customer Account.
 */

import type { PaymentChannel } from "./index.js"
import type { ProviderMode } from "./providers.js"
import type { CustomerAccountStatus } from "./customers.js"
import type { LoyaltySettings } from "./loyalty.js"

export const UNIFICATION_SECTION_KEYS = [
  "store_config",
  "store_branding_policies",
  "best_sellers",
  "edukasi_settings",
  "payment_settings",
] as const

export type UnificationSectionKey = (typeof UNIFICATION_SECTION_KEYS)[number]

export interface StoreBrandingConfig {
  storeName: string
  logoUrl: string
  logoAlt: string
  footerTagline: string
  copyrightText: string
  defaultSeoTitle: string
  defaultSeoDescription: string
}

export interface StoreNavLinkItem {
  id: string
  label: string
  href: string
  isActive: boolean
  sortOrder: number
  badge?: string | null
  openInNewTab?: boolean
}

export interface StoreBusinessRulesConfig {
  freeShippingThreshold: number
  shippingInsuranceFee: number
  lowStockThreshold: number
  returnClaimWindowHours: number
  /** Poin Dispo parameters; missing on configs saved before the program existed. */
  loyalty?: LoyaltySettings
}

export interface StorePoliciesConfig {
  pdpShippingSummary: string
  pdpWhatsappTemplate: string
  defaultStorageGuide: string
  medicalSafetyNotice: string
  unboxingPolicyTitle: string
  unboxingPolicyBody: string
  unboxingPolicyPoints: string[]
  checkoutTermsLabel: string
  checkoutTermsDescription: string
  /** Janji waktu tinjauan klaim retur, mis. "1x24 jam kerja". */
  returnReviewSla: string
  /** Pilihan alasan di formulir klaim retur (urut sesuai tampilan). */
  returnReasons: string[]
  /** Keranjang: teks saat gratis ongkir tercapai. */
  cartFreeShippingUnlockedText: string
  /** Keranjang: deskripsi saat keranjang kosong. */
  cartEmptyDescription: string
  /** Halaman produk: ringkasan jaminan. */
  pdpGuaranteeSummary: string
  /** Checkout: judul asuransi pengiriman. */
  shippingInsuranceTitle: string
  /** Checkout: deskripsi asuransi pengiriman. */
  shippingInsuranceDescription: string
  /** Checkout: petunjuk pinpoint kurir instan. */
  instantCourierPinpointHint: string
  /** Riwayat pesanan: keterangan setelah pembayaran terverifikasi. */
  orderPaidStatusNote: string
  /** Akun: nama program poin loyalitas. */
  loyaltyPointsLabel: string
}

export interface StoreBrandingPoliciesConfig {
  branding: StoreBrandingConfig
  headerNavLinks: StoreNavLinkItem[]
  footerServiceLinks: StoreNavLinkItem[]
  /** Kolom "Informasi" di Footer (Tentang, kebijakan, lokasi, kontak). */
  footerInfoLinks: StoreNavLinkItem[]
  businessRules: StoreBusinessRulesConfig
  policies: StorePoliciesConfig
}

export type BestSellersSelectionMode = "auto_popular" | "manual"

export interface BestSellersConfig {
  enabled: boolean
  heading: string
  subheading: string
  ctaLabel: string
  ctaHref: string
  selectionMode: BestSellersSelectionMode
  productIds: string[]
  maxItems: number
}

export interface EdukasiSettingsConfig {
  homepageHeading: string
  homepageCtaLabel: string
  pageBadge: string
  pageTitle: string
  pageDescription: string
  seoTitle: string
  seoDescription: string
}

export type PaymentChannelGroup = "qris" | "va" | "ewallet" | "card"

export interface PaymentChannelConfig {
  id: PaymentChannel | string
  group: PaymentChannelGroup
  label: string
  shortBadge: string
  badgeColor: string
  subtitle: string
  feeLabel: string
  settlement: string
  description: string
  /** URL logo kanal (Garage `storefront-assets/payment/*`); kosong = tampil shortBadge. */
  logoUrl?: string
  enabled: boolean
  sortOrder: number
}

export interface PaymentSettingsConfig {
  channels: PaymentChannelConfig[]
  qrisExpiryMinutes: number
  ewalletExpiryMinutes: number
  vaExpiryMinutes: number
  autoCancelOnExpiry: boolean
}

export type StaticPageStatus = "draft" | "published"

export interface StaticPageRecord {
  id: string
  slug: string
  title: string
  badge: string | null
  contentHtml: string
  seoTitle: string | null
  seoDescription: string | null
  status: StaticPageStatus
  updatedBy: string | null
  createdAt: string
  updatedAt: string
}

export interface StaticPageUpsertPayload {
  slug: string
  title: string
  badge?: string | null
  contentHtml: string
  seoTitle?: string | null
  seoDescription?: string | null
  status: StaticPageStatus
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

export interface StoreConfigPayload {
  paymentMethods: StoreBadgeConfigItem[]
  shippingPartners: StoreBadgeConfigItem[]
  marketplaces: StoreMarketplaceConfigItem[]
}

export interface StoreSettingsPublicPayload {
  branding: StoreBrandingConfig
  businessRules: StoreBusinessRulesConfig
  policies: StorePoliciesConfig
  edukasiSettings: EdukasiSettingsConfig
  paymentMethods: PaymentChannelConfig[]
  shippingPartners: StoreBadgeConfigItem[]
  paymentMode?: ProviderMode
  shippingMode?: ProviderMode
}

export interface PromotionApplicationMethod {
  type: "fixed" | "percentage"
  value: number
  target_type: "order" | "shipping" | "items"
  allocation?: "each" | "across" | null
  max_quantity?: number | null
  min_subtotal?: number | null
}

export interface PromotionPublicItem {
  id: string
  code: string
  type: "standard" | "buyget"
  title: string
  description?: string | null
  application_method: PromotionApplicationMethod
  is_active: boolean
  starts_at?: string | null
  ends_at?: string | null
  budget_limit?: number | null
  budget_used?: number | null
}

export interface PromotionValidationResult {
  is_valid: boolean
  message?: string
  promotion?: PromotionPublicItem
  discount_amount: number
  shipping_discount_amount?: number
  order_discount_amount?: number
}

export type ReturnClaimStatus = "pending_review" | "approved" | "rejected" | "refunded"

export interface ReturnClaimItem {
  sku: string
  title: string
  quantity: number
  unit_price: number
  batch_number?: string | null
}

export interface ReturnClaimRecord {
  id: string
  order_id: string
  display_id: string
  customer_id: string | null
  customer_name: string
  customer_contact: string
  reason: string
  description: string
  unboxing_video_url: string
  photo_urls: string[]
  items: ReturnClaimItem[]
  refund_amount: number
  status: ReturnClaimStatus
  reviewer_email: string | null
  review_note: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export interface AdminOverviewKpis {
  totalRevenue: number
  totalOrders: number
  newOrdersCount: number
  readyToShipCount: number
  pendingReturnsCount: number
  lowStockCount: number
  paidOrdersCount: number
  averageOrderValue: number
}

export interface AdminOverviewTrendPoint {
  date: string
  label: string
  revenue: number
  ordersCount: number
}

export interface AdminOverviewLowStockItem {
  variantId: string
  productId: string
  title: string
  sku: string
  availableQuantity: number
  stockedQuantity: number
  reservedQuantity: number
}

export interface AdminOverviewTopProduct {
  productId: string
  sku: string
  title: string
  categoryName: string
  nieAkdAkl: string | null
  unitsSold: number
  revenue: number
}

export interface AdminOverviewCategorySale {
  categoryName: string
  revenue: number
  ordersCount: number
  percentage: number
}

export interface AdminOverviewRecentOrder {
  orderId: string
  displayId: string
  createdAt: string
  customerName: string
  customerPhone: string
  primaryItemTitle: string
  itemCount: number
  paymentMethod: string
  paymentStatus: string
  courierName: string
  waybillId: string | null
  shippingStatus: string
  grossAmount: number
}

export interface AdminOverviewPayload {
  generatedAt: string
  periodDays: number
  lowStockThreshold: number
  kpis: AdminOverviewKpis
  dailyTrend: AdminOverviewTrendPoint[]
  lowStockItems: AdminOverviewLowStockItem[]
  topProducts: AdminOverviewTopProduct[]
  categorySales: AdminOverviewCategorySale[]
  recentOrders: AdminOverviewRecentOrder[]
}

export interface CustomerAddressRecord {
  id: string
  label: string
  recipient_name: string
  phone: string
  street_address: string
  area_id: string | null
  district: string | null
  city: string
  province: string
  postal_code: string
  pinpoint_note?: string | null
  latitude?: number | null
  longitude?: number | null
  is_default: boolean
}

export interface CustomerProfilePayload {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  company_name?: string | null
  has_account: boolean
  account_status?: CustomerAccountStatus
  created_at: string
  addresses?: CustomerAddressRecord[]
}
