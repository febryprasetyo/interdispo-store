import type { AdminSegmentedOption } from "../ui"

export interface InventoryLevel {
  id?: string
  location_id?: string
  stocked_quantity?: number
  reserved_quantity?: number
  available_quantity?: number
}

export interface AdminInventoryItem {
  id: string
  sku?: string | null
  title?: string | null
  stocked_quantity?: number
  reserved_quantity?: number
  location_levels?: InventoryLevel[]
}

export interface StockLocation {
  id: string
  name: string
}

export interface OpnameLocationLevel {
  id?: string
  locationId: string
  stocked: number
  reserved: number
  available: number
}

export interface OpnameRow {
  id: string
  sku: string
  title: string
  stocked: number
  reserved: number
  available: number
  locationLevels: OpnameLocationLevel[]
}

export interface OpnameVarianceItem {
  id: string
  sku: string
  title: string
  systemStocked: number
  physicalStocked: number
  delta: number
  locationLevels: OpnameLocationLevel[]
}

export type OpnameFilterMode = "all" | "critical" | "audited" | "variance"

export const OPNAME_FILTER_TABS: AdminSegmentedOption<OpnameFilterMode>[] = [
  { value: "all", label: "Semua" },
  { value: "critical", label: "Stok Kritis" },
  { value: "audited", label: "Sudah Dihitung" },
  { value: "variance", label: "Ada Selisih" },
]

export function summarizeInventoryItem(item: AdminInventoryItem): OpnameRow {
  const levels = Array.isArray(item.location_levels) ? item.location_levels : []
  let stocked = 0
  let reserved = 0
  let available = 0
  const locationLevels: OpnameLocationLevel[] = []

  if (levels.length > 0) {
    for (const lvl of levels) {
      const s = Number(lvl.stocked_quantity ?? 0)
      const r = Number(lvl.reserved_quantity ?? 0)
      const a =
        lvl.available_quantity !== undefined
          ? Number(lvl.available_quantity)
          : Math.max(0, s - r)
      const safeStocked = Number.isFinite(s) ? s : 0
      const safeReserved = Number.isFinite(r) ? r : 0
      const safeAvailable = Number.isFinite(a) ? a : 0

      stocked += safeStocked
      reserved += safeReserved
      available += safeAvailable

      if (lvl.location_id) {
        locationLevels.push({
          id: lvl.id,
          locationId: lvl.location_id,
          stocked: safeStocked,
          reserved: safeReserved,
          available: safeAvailable,
        })
      }
    }
  } else {
    stocked = Number(item.stocked_quantity ?? 0)
    reserved = Number(item.reserved_quantity ?? 0)
    available = Math.max(0, stocked - reserved)
  }

  return {
    id: item.id,
    sku: item.sku?.trim() || "TANPA-SKU",
    title: item.title?.trim() || "Item Produk Tanpa Nama",
    stocked,
    reserved,
    available,
    locationLevels,
  }
}

export interface OpnameStats {
  totalSkus: number
  totalUnits: number
  criticalCount: number
  auditedCount: number
  varianceCount: number
}

export function computeOpnameStats(
  rows: OpnameRow[],
  physicalCounts: Record<string, string>
): OpnameStats {
  let totalUnits = 0
  let criticalCount = 0
  let auditedCount = 0
  let varianceCount = 0

  for (const row of rows) {
    totalUnits += row.stocked
    if (row.available < 20) criticalCount += 1
    const raw = physicalCounts[row.id]
    if (raw !== undefined && raw.trim() !== "") {
      auditedCount += 1
      const parsed = Number(raw)
      if (Number.isFinite(parsed) && parsed !== row.stocked) {
        varianceCount += 1
      }
    }
  }

  return {
    totalSkus: rows.length,
    totalUnits,
    criticalCount,
    auditedCount,
    varianceCount,
  }
}

export function collectOpnameVariances(
  rows: OpnameRow[],
  physicalCounts: Record<string, string>
): OpnameVarianceItem[] {
  const result: OpnameVarianceItem[] = []
  for (const row of rows) {
    const raw = physicalCounts[row.id]
    if (raw === undefined || raw.trim() === "") continue
    const parsed = Number(raw)
    if (!Number.isFinite(parsed) || parsed < 0) continue
    const physicalStocked = Math.floor(parsed)
    const delta = physicalStocked - row.stocked
    if (delta === 0) continue
    result.push({
      id: row.id,
      sku: row.sku,
      title: row.title,
      systemStocked: row.stocked,
      physicalStocked,
      delta,
      locationLevels: row.locationLevels,
    })
  }
  return result
}

export function filterOpnameRows(
  rows: OpnameRow[],
  physicalCounts: Record<string, string>,
  filterMode: OpnameFilterMode,
  searchQuery: string
): OpnameRow[] {
  const q = searchQuery.trim().toLowerCase()
  return rows.filter((row) => {
    const raw = physicalCounts[row.id]
    const hasAudit = raw !== undefined && raw.trim() !== ""
    const parsed = hasAudit ? Number(raw) : null
    const hasVariance =
      hasAudit &&
      parsed !== null &&
      Number.isFinite(parsed) &&
      parsed !== row.stocked

    if (filterMode === "critical" && row.available >= 20) return false
    if (filterMode === "audited" && !hasAudit) return false
    if (filterMode === "variance" && !hasVariance) return false
    if (!q) return true
    return (
      row.sku.toLowerCase().includes(q) || row.title.toLowerCase().includes(q)
    )
  })
}

export function parseStockLocations(
  rawLocations?: Array<{ id?: string; name?: string }>
): StockLocation[] {
  if (!Array.isArray(rawLocations)) return []
  return rawLocations
    .filter((loc): loc is { id: string; name?: string } => Boolean(loc?.id))
    .map((loc) => ({
      id: loc.id,
      name: loc.name?.trim() || "Gudang Utama",
    }))
}

export function exportOpnameCsv(
  rows: OpnameRow[],
  physicalCounts: Record<string, string>
): void {
  const headers = [
    "SKU",
    "Nama Produk Medis",
    "Stok Sistem",
    "Reservasi",
    "Tersedia",
    "Stok Fisik",
    "Selisih",
    "Status Audit",
  ]
  const csvLines = [headers.join(",")]
  for (const row of rows) {
    const raw = physicalCounts[row.id]
    const hasAudit = raw !== undefined && raw.trim() !== ""
    const physical =
      hasAudit && Number.isFinite(Number(raw)) ? Number(raw) : ""
    const variance = typeof physical === "number" ? physical - row.stocked : ""
    const status =
      typeof physical !== "number"
        ? "Belum Dihitung"
        : variance === 0
          ? "Sesuai"
          : "Selisih"
    const escapedTitle = `"${row.title.replace(/"/g, '""')}"`
    csvLines.push(
      [
        row.sku,
        escapedTitle,
        row.stocked,
        row.reserved,
        row.available,
        physical,
        variance,
        status,
      ].join(",")
    )
  }

  const blob = new Blob([csvLines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `stock-opname-surabaya-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
