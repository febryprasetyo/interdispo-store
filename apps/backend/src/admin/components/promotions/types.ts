import type { AdminSegmentedOption, AdminStatusTone } from "../ui"
import { formatDateId, formatRupiah } from "../../lib/format"

export type PromotionType = "standard" | "buyget"
export type PromotionStatus = "active" | "draft" | "inactive"
export type PromotionStatusSegment = "all" | PromotionStatus
export type ApplicationMethodType = "percentage" | "fixed"
export type ApplicationMethodTargetType = "order" | "items" | "shipping_methods"
export type ApplicationMethodAllocation = "each" | "across"
export type CampaignBudgetType = "spend" | "usage"

export interface PromotionApplicationMethod {
  id?: string
  type?: ApplicationMethodType
  target_type?: ApplicationMethodTargetType
  allocation?: ApplicationMethodAllocation
  value?: number
  currency_code?: string | null
  max_quantity?: number | null
  apply_to_quantity?: number | null
  buy_rules_min_quantity?: number | null
}

export interface CampaignBudgetRecord {
  id?: string
  type?: CampaignBudgetType | string
  currency_code?: string | null
  limit?: number | null
  used?: number | null
  attribute?: string | null
}

export interface CampaignRecord {
  id: string
  name: string
  description?: string | null
  campaign_identifier: string
  starts_at?: string | null
  ends_at?: string | null
  budget?: CampaignBudgetRecord | null
  created_at?: string
  updated_at?: string
}

export interface PromotionRecord {
  id: string
  code?: string
  type?: PromotionType
  status?: PromotionStatus
  is_automatic?: boolean
  limit?: number | null
  used?: number | null
  campaign_id?: string | null
  campaign?: CampaignRecord | null
  application_method?: PromotionApplicationMethod | null
  created_at?: string
  updated_at?: string
}

export interface CreatePromotionInput {
  code: string
  type: PromotionType
  status?: PromotionStatus
  is_automatic?: boolean
  campaign_id?: string | null
  limit?: number | null
  application_method: {
    type: ApplicationMethodType
    target_type: ApplicationMethodTargetType
    allocation?: ApplicationMethodAllocation
    value: number
    currency_code?: string | null
    apply_to_quantity?: number | null
    buy_rules_min_quantity?: number | null
  }
}

export interface UpdatePromotionInput {
  code?: string
  type?: PromotionType
  status?: PromotionStatus
  is_automatic?: boolean
  campaign_id?: string | null
  limit?: number | null
  application_method?: {
    type?: ApplicationMethodType
    target_type?: ApplicationMethodTargetType
    allocation?: ApplicationMethodAllocation
    value?: number
    currency_code?: string | null
    apply_to_quantity?: number | null
    buy_rules_min_quantity?: number | null
  }
}

export interface CreateCampaignInput {
  name: string
  campaign_identifier: string
  description?: string | null
  starts_at?: string | null
  ends_at?: string | null
  budget?: {
    type: CampaignBudgetType
    currency_code?: string | null
    limit?: number | null
  } | null
}

export interface UpdateCampaignInput {
  name?: string
  campaign_identifier?: string
  description?: string | null
  starts_at?: string | null
  ends_at?: string | null
  budget?: {
    limit?: number | null
  }
}

export interface PromotionsKpiSummary {
  totalPromotions: number
  activePromotions: number
  totalCampaigns: number
  automaticPromotions: number
}

export const PROMOTION_SEGMENT_OPTIONS: AdminSegmentedOption<PromotionStatusSegment>[] = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "draft", label: "Draft" },
  { value: "inactive", label: "Nonaktif" },
]

export function formatPromoCount(value: number): string {
  return new Intl.NumberFormat("id-ID").format(Number.isFinite(value) ? value : 0)
}

export function getPromotionStatusMeta(status?: string): {
  tone: AdminStatusTone
  label: string
} {
  switch (status) {
    case "active":
      return { tone: "success", label: "Aktif" }
    case "draft":
      return { tone: "warning", label: "Draft" }
    case "inactive":
      return { tone: "neutral", label: "Nonaktif" }
    default:
      return { tone: "neutral", label: status || "Draft" }
  }
}

export function getPromotionTypeLabel(type?: string): string {
  return type === "buyget" ? "Beli X Gratis Y" : "Standar"
}

export function formatPromotionDiscount(method?: PromotionApplicationMethod | null): string {
  if (!method || typeof method.value !== "number") return "—"
  if (method.type === "percentage") {
    return `${method.value}%`
  }
  return formatRupiah(method.value)
}

export function getCampaignPeriodStatus(campaign: CampaignRecord): {
  tone: AdminStatusTone
  label: string
} {
  const now = Date.now()
  const startMs = campaign.starts_at ? new Date(campaign.starts_at).getTime() : null
  const endMs = campaign.ends_at ? new Date(campaign.ends_at).getTime() : null

  if (endMs && !Number.isNaN(endMs) && endMs < now) {
    return { tone: "neutral", label: "Berakhir" }
  }
  if (startMs && !Number.isNaN(startMs) && startMs > now) {
    return { tone: "info", label: "Terjadwal" }
  }
  return { tone: "success", label: "Berjalan" }
}

export function formatCampaignPeriod(campaign: CampaignRecord): string {
  const start = campaign.starts_at ? formatDateId(campaign.starts_at) : null
  const end = campaign.ends_at ? formatDateId(campaign.ends_at) : null
  if (start && end) return `${start} – ${end}`
  if (start) return `Mulai ${start}`
  if (end) return `Hingga ${end}`
  return "Tanpa batas waktu"
}

export function formatCampaignBudget(budget?: CampaignBudgetRecord | null): string {
  if (!budget || budget.limit == null) {
    return "Tanpa batas"
  }
  const used = typeof budget.used === "number" ? budget.used : 0
  if (budget.type === "spend") {
    return `${formatRupiah(used)} / ${formatRupiah(budget.limit)}`
  }
  return `${formatPromoCount(used)} / ${formatPromoCount(budget.limit)} pakai`
}

export function slugifyCampaignIdentifier(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function toDateInputValue(isoString?: string | null): string {
  if (!isoString) return ""
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return ""
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, "0")
  const day = String(parsed.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function fromDateInputValue(dateValue: string, endOfDay = false): string | null {
  const trimmed = dateValue.trim()
  if (!trimmed) return null
  const suffix = endOfDay ? "T23:59:59.000Z" : "T00:00:00.000Z"
  const parsed = new Date(`${trimmed}${suffix}`)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}
