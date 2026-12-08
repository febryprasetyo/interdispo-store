import { useEffect, useState } from "react"
import type { LoyaltyOverview } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatRupiah } from "../../lib/format"
import { type AdminKpiItem, AdminKpiStrip, ClockSolid, CreditCard, Tag, Users } from "../ui"
import { fetchLoyaltyOverviewApi } from "./points-api"
import { formatPoints } from "./points-labels"

/** Poin Dispo program KPIs for the customers page; hides itself if the overview cannot load. */
export function LoyaltyKpiStrip({ refreshKey = 0 }: { refreshKey?: number }) {
  const [overview, setOverview] = useState<LoyaltyOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchLoyaltyOverviewApi()
      .then((data) => {
        if (cancelled) return
        setOverview(data)
        setFailed(false)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  if (failed) return null
  const o = overview
  const items: AdminKpiItem[] = [
    {
      label: "Poin Aktif Beredar",
      value: o ? formatPoints(o.outstandingActivePoints) : "—",
      sub: o ? `Nilai ${formatRupiah(o.outstandingValueRupiah)}${o.pointsEnabled ? "" : " · program nonaktif"}` : "",
      icon: <CreditCard className="w-4 h-4" />,
    },
    {
      label: "Pemegang Saldo Poin",
      value: o ? formatPoints(o.membersWithBalance) : "—",
      sub: o ? `${formatPoints(o.pendingPoints)} poin masih tertunda` : "",
      icon: <Users className="w-4 h-4" />,
    },
    {
      label: "Poin Dipakai Bulan Ini",
      value: o ? formatPoints(o.redeemedThisMonth) : "—",
      sub: o ? `Potongan ${formatRupiah(o.redeemedThisMonth * o.pointValueRupiah)}` : "",
      icon: <Tag className="w-4 h-4" />,
    },
    {
      label: "Poin Hangus Bulan Ini",
      value: o ? formatPoints(o.expiredThisMonth) : "—",
      sub: "Melewati masa berlaku",
      icon: <ClockSolid className="w-4 h-4" />,
    },
  ]
  return <AdminKpiStrip items={items} loading={loading && !o} columns={4} />
}
