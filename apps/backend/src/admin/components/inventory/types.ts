import type { AdminStatusTone } from "../ui"

export const CRITICAL_STOCK_THRESHOLD = 20

export interface StockLocationAddress {
  address_1?: string | null
  address_2?: string | null
  city?: string | null
  province?: string | null
  postal_code?: string | null
  country_code?: string | null
}

export interface StockLocationOption {
  id: string
  name: string
  address?: StockLocationAddress | null
}

export interface InventoryLocationLevel {
  id: string
  inventory_item_id?: string
  location_id: string
  stocked_quantity: number
  reserved_quantity: number
  incoming_quantity?: number
  available_quantity?: number
  stock_locations?: StockLocationOption[]
}

export interface InventoryItemRecord {
  id: string
  sku?: string | null
  title?: string | null
  description?: string | null
  thumbnail?: string | null
  origin_country?: string | null
  hs_code?: string | null
  mid_code?: string | null
  material?: string | null
  weight?: number | null
  length?: number | null
  height?: number | null
  width?: number | null
  requires_shipping?: boolean
  stocked_quantity?: number
  reserved_quantity?: number
  location_levels?: InventoryLocationLevel[]
  created_at?: string | null
  updated_at?: string | null
  metadata?: Record<string, unknown> | null
}

export interface ReservationItemSummary {
  id: string
  sku?: string | null
  title?: string | null
  thumbnail?: string | null
}

export interface ReservationRecord {
  id: string
  inventory_item_id: string
  location_id: string
  quantity: number
  line_item_id?: string | null
  description?: string | null
  external_id?: string | null
  allow_backorder?: boolean
  created_by?: string | null
  created_at?: string | null
  updated_at?: string | null
  metadata?: Record<string, unknown> | null
  inventory_item?: ReservationItemSummary | null
}

export type InventoryStockSegment = "all" | "healthy" | "critical" | "empty"

export const INVENTORY_STOCK_SEGMENT_OPTIONS: Array<{
  value: InventoryStockSegment
  label: string
}> = [
  { value: "all", label: "Semua" },
  { value: "healthy", label: "Stok Aman" },
  { value: "critical", label: "Stok Kritis" },
  { value: "empty", label: "Stok Habis" },
]

export interface InventoryKpiMetrics {
  totalSkus: number
  totalAvailable: number
  totalReserved: number
  criticalCount: number
}

export interface InventoryStockTotals {
  stocked: number
  reserved: number
  available: number
  locationCount: number
}

export interface InventoryStockStatusMeta {
  segment: Exclude<InventoryStockSegment, "all">
  label: string
  tone: AdminStatusTone
}

export interface CreateInventoryItemInput {
  sku?: string
  title?: string
  description?: string
  origin_country?: string
  hs_code?: string
  mid_code?: string
  material?: string
  weight?: number
  length?: number
  height?: number
  width?: number
  requires_shipping?: boolean
}

export interface UpdateInventoryItemInput {
  sku?: string | null
  title?: string | null
  description?: string | null
  origin_country?: string | null
  hs_code?: string | null
  mid_code?: string | null
  material?: string | null
  weight?: number | null
  length?: number | null
  height?: number | null
  width?: number | null
  requires_shipping?: boolean
}

export interface CreateLocationLevelInput {
  location_id: string
  stocked_quantity?: number
  incoming_quantity?: number
}

export interface UpdateLocationLevelInput {
  stocked_quantity?: number
  incoming_quantity?: number
}

export interface CreateReservationInput {
  inventory_item_id: string
  location_id: string
  quantity: number
  description?: string
  line_item_id?: string
  allow_backorder?: boolean
  metadata?: Record<string, unknown>
}

export interface UpdateReservationInput {
  quantity?: number
  location_id?: string
  description?: string | null
  metadata?: Record<string, unknown> | null
}

export function formatInventoryNumber(value: number | null | undefined): string {
  const safe = Number.isFinite(Number(value)) ? Number(value) : 0
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(safe)
}

export function computeInventoryItemTotals(
  item: InventoryItemRecord
): InventoryStockTotals {
  const levels = Array.isArray(item.location_levels) ? item.location_levels : []
  if (levels.length > 0) {
    let stocked = 0
    let reserved = 0
    let available = 0
    for (const lvl of levels) {
      const s = Number(lvl.stocked_quantity ?? 0)
      const r = Number(lvl.reserved_quantity ?? 0)
      const a =
        lvl.available_quantity !== undefined && lvl.available_quantity !== null
          ? Number(lvl.available_quantity)
          : Math.max(0, s - r)
      stocked += Number.isFinite(s) ? s : 0
      reserved += Number.isFinite(r) ? r : 0
      available += Number.isFinite(a) ? a : 0
    }
    return {
      stocked,
      reserved,
      available,
      locationCount: levels.length,
    }
  }

  const stocked = Number.isFinite(Number(item.stocked_quantity))
    ? Number(item.stocked_quantity)
    : 0
  const reserved = Number.isFinite(Number(item.reserved_quantity))
    ? Number(item.reserved_quantity)
    : 0
  return {
    stocked,
    reserved,
    available: Math.max(0, stocked - reserved),
    locationCount: 0,
  }
}

export function getInventoryStockStatus(
  available: number
): InventoryStockStatusMeta {
  if (available <= 0) {
    return { segment: "empty", label: "Stok Habis", tone: "danger" }
  }
  if (available < CRITICAL_STOCK_THRESHOLD) {
    return { segment: "critical", label: "Stok Kritis", tone: "warning" }
  }
  return { segment: "healthy", label: "Stok Aman", tone: "success" }
}

export function matchesInventorySegment(
  item: InventoryItemRecord,
  segment: InventoryStockSegment
): boolean {
  if (segment === "all") return true
  const { available } = computeInventoryItemTotals(item)
  if (segment === "empty") return available <= 0
  if (segment === "critical") return available > 0 && available < CRITICAL_STOCK_THRESHOLD
  return available >= CRITICAL_STOCK_THRESHOLD
}

export function computeInventoryKpis(
  items: InventoryItemRecord[],
  totalCount?: number
): InventoryKpiMetrics {
  let totalAvailable = 0
  let totalReserved = 0
  let criticalCount = 0

  for (const item of items) {
    const totals = computeInventoryItemTotals(item)
    totalAvailable += totals.available
    totalReserved += totals.reserved
    if (totals.available < CRITICAL_STOCK_THRESHOLD) {
      criticalCount += 1
    }
  }

  return {
    totalSkus: typeof totalCount === "number" ? totalCount : items.length,
    totalAvailable,
    totalReserved,
    criticalCount,
  }
}

export function resolveLocationName(
  locationId: string | null | undefined,
  locations: StockLocationOption[]
): string {
  if (!locationId) return "Lokasi tidak diketahui"
  const match = locations.find((loc) => loc.id === locationId)
  return match?.name?.trim() || locationId
}

export function getInventoryDisplaySku(item: {
  sku?: string | null
  id?: string
}): string {
  return item.sku?.trim() || "TANPA-SKU"
}

export function getInventoryDisplayTitle(item: {
  title?: string | null
  sku?: string | null
}): string {
  return item.title?.trim() || item.sku?.trim() || "Item Inventaris Tanpa Judul"
}
