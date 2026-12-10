import type { AdminSegmentedOption, AdminStatusTone } from "../ui"

export interface DraftOrderAddress {
  id?: string
  first_name?: string | null
  last_name?: string | null
  company?: string | null
  phone?: string | null
  address_1?: string | null
  address_2?: string | null
  city?: string | null
  province?: string | null
  postal_code?: string | null
  country_code?: string | null
  metadata?: Record<string, unknown> | null
}

export interface DraftOrderCustomerSummary {
  id: string
  email?: string | null
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
}

export interface DraftOrderItem {
  id: string
  title: string
  subtitle?: string | null
  thumbnail?: string | null
  variant_id?: string | null
  variant_title?: string | null
  variant_sku?: string | null
  quantity: number
  unit_price: number
  subtotal: number
  total: number
  metadata?: Record<string, unknown> | null
  variant?: {
    id?: string
    title?: string | null
    sku?: string | null
    product?: {
      id?: string
      title?: string | null
      thumbnail?: string | null
    } | null
  } | null
}

export interface DraftOrderShippingMethod {
  id?: string
  name?: string | null
  amount?: number | null
  shipping_option_id?: string | null
  data?: Record<string, unknown> | null
}

export interface DraftOrderSummaryTotals {
  current_order_total?: number
  original_order_total?: number
  paid_total?: number
  refunded_total?: number
}

export interface DraftOrderRecord {
  id: string
  display_id: string | number | null
  displayId: string
  status: string
  email: string | null
  customer_id: string | null
  region_id: string | null
  sales_channel_id: string | null
  currency_code: string
  created_at: string | null
  updated_at: string | null
  subtotal: number
  discount_total: number
  shipping_total: number
  tax_total: number
  total: number
  items: DraftOrderItem[]
  shipping_address: DraftOrderAddress | null
  billing_address: DraftOrderAddress | null
  customer: DraftOrderCustomerSummary | null
  shipping_methods: DraftOrderShippingMethod[]
  summary: DraftOrderSummaryTotals | null
  metadata: Record<string, unknown> | null
  note: string
}

export interface DraftOrderListResult {
  draftOrders: DraftOrderRecord[]
  count: number
  offset: number
  limit: number
}

export type DraftOrderListSegment = "all" | "open" | "completed"

export interface DraftOrderKpiMetrics {
  total: number
  open: number
  completed: number
  estimatedValue: number
  last7Days: number
}

export interface CreateDraftOrderItemInput {
  variant_id?: string
  title?: string
  quantity: number
  unit_price?: number
  metadata?: Record<string, unknown>
}

export interface CreateDraftOrderInput {
  region_id: string
  currency_code?: string
  email?: string
  customer_id?: string
  sales_channel_id?: string
  shipping_address?: DraftOrderAddress
  billing_address?: DraftOrderAddress
  items: CreateDraftOrderItemInput[]
  shipping_methods?: Array<{ shipping_option_id: string }>
  metadata?: Record<string, unknown>
}

export interface UpdateDraftOrderInput {
  email?: string
  customer_id?: string
  sales_channel_id?: string
  shipping_address?: DraftOrderAddress
  billing_address?: DraftOrderAddress
  metadata?: Record<string, unknown> | null
}

export interface DraftOrderEditItemInput {
  variant_id?: string
  title?: string
  quantity: number
  unit_price?: number | null
  internal_note?: string | null
  metadata?: Record<string, unknown> | null
}

export interface DraftOrderEditUpdateItemInput {
  quantity: number
  unit_price?: number | null
  internal_note?: string | null
  metadata?: Record<string, unknown> | null
}

export interface DraftOrderPreviewRecord {
  id: string
  items: DraftOrderItem[]
  subtotal: number
  discount_total: number
  shipping_total: number
  tax_total: number
  total: number
  order_change?: {
    id?: string
    actions?: Array<{
      id: string
      action?: string
      reference_id?: string | null
      details?: Record<string, unknown> | null
    }>
  } | null
}

export interface ProductVariantOption {
  id: string
  title: string
  sku: string | null
  unitPrice: number
  currencyCode: string
  inventoryQuantity: number | null
}

export interface ProductSearchOption {
  id: string
  title: string
  thumbnail: string | null
  variants: ProductVariantOption[]
}

export interface CustomerSearchOption {
  id: string
  email: string
  name: string
  phone: string | null
}

export interface RegionOption {
  id: string
  name: string
  currency_code: string
  countries: Array<{ iso_2: string; display_name?: string }>
}

export interface ShippingOptionItem {
  id: string
  name: string
  amount: number
  price_type?: string | null
}

export const DRAFT_ORDER_SEGMENT_OPTIONS: AdminSegmentedOption<DraftOrderListSegment>[] = [
  { value: "all", label: "Semua" },
  { value: "open", label: "Aktif" },
  { value: "completed", label: "Selesai / Dikonversi" },
]

export function formatDraftDisplayId(
  displayId: string | number | null | undefined,
  fallbackId?: string
): string {
  if (displayId !== null && displayId !== undefined && String(displayId).trim() !== "") {
    return `#${String(displayId).trim()}`
  }
  if (fallbackId) {
    return `#${fallbackId.slice(-6).toUpperCase()}`
  }
  return "#—"
}

export function isDraftOrderCompleted(status: string | null | undefined): boolean {
  const normalized = (status ?? "").toLowerCase()
  return normalized === "completed" || normalized === "archived" || normalized === "canceled"
}

export function getDraftOrderStatusMeta(
  status: string | null | undefined
): { label: string; tone: AdminStatusTone } {
  switch ((status ?? "").toLowerCase()) {
    case "completed":
      return { label: "Dikonversi", tone: "success" }
    case "canceled":
    case "cancelled":
      return { label: "Dibatalkan", tone: "danger" }
    case "archived":
      return { label: "Diarsipkan", tone: "neutral" }
    case "draft":
    case "pending":
    case "open":
    default:
      return { label: "Draf Aktif", tone: "info" }
  }
}

export function resolveDraftCustomerName(draft: DraftOrderRecord): string {
  const fromCustomer = [draft.customer?.first_name, draft.customer?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim()
  if (fromCustomer) return fromCustomer

  const fromAddress = [draft.shipping_address?.first_name, draft.shipping_address?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim()
  if (fromAddress) return fromAddress

  return draft.email || "Pelanggan Tamu"
}

export function extractDraftNote(metadata: Record<string, unknown> | null | undefined): string {
  if (!metadata) return ""
  const candidates = [metadata.note, metadata.draft_note, metadata.internal_note, metadata.notes]
  for (const val of candidates) {
    if (typeof val === "string" && val.trim()) {
      return val.trim()
    }
  }
  return ""
}
