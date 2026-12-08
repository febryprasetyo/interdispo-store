import type {
  PointsEntryStatus,
  PointsEntryType,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { StatusTone } from "../../lib/format"

export const POINTS_STATUS_META: Record<PointsEntryStatus, { label: string; tone: StatusTone }> = {
  pending: { label: "Tertunda", tone: "warning" },
  active: { label: "Aktif", tone: "success" },
  void: { label: "Dibatalkan", tone: "neutral" },
}

export const POINTS_ENTRY_TITLES: Record<PointsEntryType, string> = {
  earn: "Poin dari belanja",
  redeem: "Dipakai di checkout",
  redeem_reversal: "Poin dikembalikan",
  clawback: "Ditarik (pengembalian dana)",
  expire: "Kedaluwarsa",
  adjust: "Koreksi admin",
  opening: "Saldo awal",
}

/** System reasons stored on ledger rows, in words an admin can read. */
export function describePointsReason(reason: string | null): string | null {
  if (!reason) return null
  if (reason === "order_canceled") return "Pesanan dibatalkan"
  if (reason === "payment_refund") return "Refund pembayaran"
  if (reason.startsWith("return:")) return `Klaim retur ${reason.slice("return:".length)}`
  return reason
}

export const formatPoints = (points: number) => points.toLocaleString("id-ID")

export const formatSignedPoints = (points: number) =>
  `${points > 0 ? "+" : points < 0 ? "-" : ""}${formatPoints(Math.abs(points))}`
