export interface InventoryLevel {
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

export interface OpnameRow {
  id: string
  sku: string
  title: string
  stocked: number
  reserved: number
  available: number
}

export type OpnameFilterMode = "all" | "critical" | "variance" | "audited"

export const OPNAME_FILTER_TABS = [
  { id: "all", label: "Semua SKU" },
  { id: "critical", label: "Stok Kritis (<20)" },
  { id: "variance", label: "Ada Selisih" },
  { id: "audited", label: "Sudah Dihitung" },
] as const

export function summarizeInventoryItem(item: AdminInventoryItem): OpnameRow {
  const levels = Array.isArray(item.location_levels) ? item.location_levels : []
  let stocked = 0
  let reserved = 0
  let available = 0

  if (levels.length > 0) {
    for (const lvl of levels) {
      const s = Number(lvl.stocked_quantity ?? 0)
      const r = Number(lvl.reserved_quantity ?? 0)
      const a =
        lvl.available_quantity !== undefined
          ? Number(lvl.available_quantity)
          : Math.max(0, s - r)
      stocked += Number.isFinite(s) ? s : 0
      reserved += Number.isFinite(r) ? r : 0
      available += Number.isFinite(a) ? a : 0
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
