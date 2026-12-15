import type { AdminStatusTone } from "../ui"
import { formatDateId } from "../../lib/format"

export type PriceListStatus = "active" | "draft"
export type PriceListType = "sale" | "override"
export type PriceListStatusFilter = "all" | PriceListStatus

export interface PriceListPriceRecord {
  id: string
  variant_id: string
  currency_code: string
  amount: number
  min_quantity?: number | null
  max_quantity?: number | null
  rules?: Record<string, unknown> | null
}

export interface PriceListRecord {
  id: string
  title: string
  description: string
  type: PriceListType
  status: PriceListStatus
  starts_at?: string | null
  ends_at?: string | null
  prices?: PriceListPriceRecord[]
  rules?: Record<string, unknown> | null
  created_at?: string | null
  updated_at?: string | null
}

export interface PriceListListResponse {
  price_lists: PriceListRecord[]
  count: number
  offset: number
  limit: number
}

export interface PriceListDetailResponse {
  price_list: PriceListRecord
}

export interface PriceListMutationInput {
  title: string
  description: string
  type: PriceListType
  status: PriceListStatus
  starts_at?: string | null
  ends_at?: string | null
}

export interface VariantPriceCreateInput {
  variant_id: string
  currency_code: string
  amount: number
  min_quantity?: number | null
  max_quantity?: number | null
}

export interface VariantPriceUpdateInput {
  id: string
  variant_id: string
  currency_code: string
  amount: number
  min_quantity?: number | null
  max_quantity?: number | null
}

export interface ProductVariantOption {
  variant_id: string
  product_id: string
  product_title: string
  variant_title: string
  sku?: string | null
}

export interface PriceListKpiSummary {
  totalPriceLists: number
  activeCount: number
  draftCount: number
  totalSpecialPrices: number
}

export function getPriceListStatusMeta(status?: string | null): {
  label: string
  tone: AdminStatusTone
} {
  if (status === "active") {
    return { label: "Aktif", tone: "success" }
  }
  return { label: "Draft", tone: "warning" }
}

export function getPriceListTypeLabel(type?: string | null): string {
  return type === "override" ? "Harga Override" : "Harga Diskon"
}

export function getPriceListPriceCount(record: PriceListRecord): number {
  return Array.isArray(record.prices) ? record.prices.length : 0
}

export function toDateTimeLocalInput(iso?: string | null): string {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromDateTimeLocalInput(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const date = new Date(trimmed)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

export function formatPriceListPeriod(
  startsAt?: string | null,
  endsAt?: string | null
): string {
  if (!startsAt && !endsAt) return "Tanpa batas waktu"
  if (startsAt && endsAt) {
    return `${formatDateId(startsAt)} – ${formatDateId(endsAt)}`
  }
  if (startsAt) return `Mulai ${formatDateId(startsAt)}`
  return `Sampai ${formatDateId(endsAt)}`
}

export function formatQuantityRange(
  minQty?: number | null,
  maxQty?: number | null
): string {
  const hasMin = typeof minQty === "number" && minQty > 0
  const hasMax = typeof maxQty === "number" && maxQty > 0
  if (hasMin && hasMax) return `${minQty} – ${maxQty} unit`
  if (hasMin) return `Min. ${minQty} unit`
  if (hasMax) return `Maks. ${maxQty} unit`
  return "Semua jumlah"
}
