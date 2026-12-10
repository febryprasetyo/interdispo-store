import type { AdminSegmentedOption, AdminStatusTone } from "../ui"

export interface CategoryRef {
  id: string
  name: string
  handle?: string
}

export interface ProductIdRef {
  id: string
}

export interface ProductCategoryRecord {
  id: string
  name: string
  handle: string
  description?: string | null
  is_active?: boolean
  is_internal?: boolean
  rank?: number | null
  parent_category_id?: string | null
  parent_category?: CategoryRef | null
  category_children?: CategoryRef[] | null
  products?: ProductIdRef[] | null
  metadata?: Record<string, unknown> | null
  created_at?: string | null
  updated_at?: string | null
}

export interface ProductCollectionRecord {
  id: string
  title: string
  handle: string
  products?: ProductIdRef[] | null
  metadata?: Record<string, unknown> | null
  created_at?: string | null
  updated_at?: string | null
}

export interface CategoryProductItem {
  id: string
  title: string
  handle?: string | null
  status?: string | null
  thumbnail?: string | null
  variants?: Array<{ id: string; title?: string | null; sku?: string | null }> | null
  created_at?: string | null
}

export interface CreateCategoryInput {
  name: string
  handle?: string
  description?: string
  is_active?: boolean
  is_internal?: boolean
  parent_category_id?: string | null
}

export interface UpdateCategoryInput {
  name?: string
  handle?: string
  description?: string
  is_active?: boolean
  is_internal?: boolean
  parent_category_id?: string | null
}

export interface CreateCollectionInput {
  title: string
  handle?: string
}

export interface UpdateCollectionInput {
  title?: string
  handle?: string
}

export type CategoryStatusSegment = "all" | "active" | "inactive" | "internal"

export const CATEGORY_SEGMENT_OPTIONS: AdminSegmentedOption<CategoryStatusSegment>[] = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
  { value: "internal", label: "Internal" },
]

export function slugifyHandle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

export function formatCategoryCount(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value)
}

export function getCategoryStatusMeta(category: Pick<ProductCategoryRecord, "is_active">): {
  tone: AdminStatusTone
  label: string
} {
  return category.is_active === false
    ? { tone: "neutral", label: "Nonaktif" }
    : { tone: "success", label: "Aktif" }
}

export function getCategoryVisibilityMeta(category: Pick<ProductCategoryRecord, "is_internal">): {
  tone: AdminStatusTone
  label: string
} {
  return category.is_internal
    ? { tone: "warning", label: "Internal" }
    : { tone: "info", label: "Publik" }
}

export function getProductStatusMeta(status?: string | null): {
  tone: AdminStatusTone
  label: string
} {
  switch ((status ?? "").toLowerCase()) {
    case "published":
      return { tone: "success", label: "Aktif" }
    case "draft":
      return { tone: "neutral", label: "Draft" }
    case "proposed":
      return { tone: "info", label: "Diajukan" }
    case "rejected":
      return { tone: "danger", label: "Ditolak" }
    default:
      return { tone: "neutral", label: status || "-" }
  }
}
