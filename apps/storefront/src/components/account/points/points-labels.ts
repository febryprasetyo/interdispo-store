import type { PointsEntryStatus, PointsEntryType, PointsLedgerEntry } from "@interdispo/shared-types"
import type { StatusTone } from "@/components/ui"

export const POINTS_STATUS_META: Record<PointsEntryStatus, { label: string; tone: StatusTone }> = {
  pending: { label: "Tertunda", tone: "warning" },
  active: { label: "Aktif", tone: "success" },
  void: { label: "Dibatalkan", tone: "neutral" },
}

const ENTRY_TITLES: Record<PointsEntryType, string> = {
  earn: "Poin dari belanja",
  redeem: "Dipakai untuk potongan belanja",
  redeem_reversal: "Poin dikembalikan",
  clawback: "Ditarik karena pengembalian dana",
  expire: "Poin kedaluwarsa",
  adjust: "Penyesuaian oleh admin",
  opening: "Saldo awal",
}

export function pointsEntryTitle(entry: PointsLedgerEntry): string {
  const base = ENTRY_TITLES[entry.entryType] ?? "Perubahan poin"
  return entry.orderDisplayId ? `${base} · ${entry.orderDisplayId}` : base
}

export function formatPointsDate(iso: string | null): string {
  if (!iso) return "-"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "-"
  return date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
}

export const formatPoints = (points: number) => points.toLocaleString("id-ID")
