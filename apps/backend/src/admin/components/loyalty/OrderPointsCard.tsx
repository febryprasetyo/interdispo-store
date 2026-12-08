import type { AdminOrderPoints } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatRupiah, getStatusToneStyle } from "../../lib/format"
import { POINTS_STATUS_META, formatPoints } from "./points-labels"

/** Poin Dispo earned and used on one order, inside the order detail side widget. */
export function OrderPointsCard({ points }: { points: AdminOrderPoints | undefined }) {
  if (!points || (!points.earned && points.redeemed <= 0)) return null
  const earnedMeta = points.earned ? POINTS_STATUS_META[points.earned.status] : null

  return (
    <div
      className="rounded-lg border p-3 space-y-2 text-[11px]"
      style={{ backgroundColor: "var(--id-surface-subtle)", borderColor: "var(--id-border)" }}
    >
      <div className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
        Poin Dispo
      </div>
      {points.earned && earnedMeta ? (
        <div className="flex items-center justify-between gap-2">
          <span style={{ color: "var(--id-text-muted)" }}>Poin didapat</span>
          <span className="flex items-center gap-1.5">
            <span className="font-mono font-semibold" style={{ color: "var(--id-text)" }}>
              {formatPoints(points.earned.points)}
            </span>
            <span
              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold"
              style={getStatusToneStyle(earnedMeta.tone)}
            >
              {earnedMeta.label}
            </span>
          </span>
        </div>
      ) : null}
      {points.redeemed > 0 ? (
        <div className="flex items-center justify-between gap-2">
          <span style={{ color: "var(--id-text-muted)" }}>Poin dipakai</span>
          <span className="font-mono font-semibold" style={{ color: "var(--id-text)" }}>
            {formatPoints(points.redeemed)} (-{formatRupiah(points.discountAmount)})
          </span>
        </div>
      ) : null}
    </div>
  )
}
