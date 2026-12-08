import { Button, toast } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import type {
  AdminCustomerPoints,
  AdminPointsAdjustInput,
  PointsLedgerEntry,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatDateId, formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFeedbackBanner,
  AdminStatusBadge,
  PencilSquare,
  SectionCard,
} from "../ui"
import {
  adjustCustomerPointsApi,
  fetchCustomerPointsApi,
  fetchCustomerPointsHistoryApi,
} from "./points-api"
import { PointsAdjustModal } from "./PointsAdjustModal"
import {
  POINTS_ENTRY_TITLES,
  POINTS_STATUS_META,
  describePointsReason,
  formatPoints,
  formatSignedPoints,
} from "./points-labels"

const PAGE_SIZE = 10

export interface CustomerPointsSectionProps {
  customerId: string
  customerName: string
  canAdjust: boolean
}

const columns: AdminDataColumn<PointsLedgerEntry>[] = [
  { key: "createdAt", header: "Tanggal", width: 150, render: (row) => formatDateTimeId(row.createdAt) },
  {
    key: "entryType",
    header: "Keterangan",
    render: (row) => {
      const reason = describePointsReason(row.reason)
      return (
        <div className="flex flex-col">
          <span className="text-ui-fg-base">
            {POINTS_ENTRY_TITLES[row.entryType] ?? row.entryType}
            {row.orderDisplayId ? ` · ${row.orderDisplayId}` : ""}
          </span>
          {reason ? <span className="text-xs text-ui-fg-muted">{reason}</span> : null}
        </div>
      )
    },
  },
  {
    key: "status",
    header: "Status",
    width: 110,
    render: (row) => {
      const meta = POINTS_STATUS_META[row.status]
      return <AdminStatusBadge tone={meta.tone} label={meta.label} />
    },
  },
  {
    key: "points",
    header: "Poin",
    align: "right",
    width: 90,
    mono: true,
    render: (row) => formatSignedPoints(row.points),
  },
  {
    key: "expiresAt",
    header: "Berlaku s.d.",
    width: 120,
    render: (row) => (row.expiresAt && row.points > 0 ? formatDateId(row.expiresAt) : "—"),
  },
  {
    key: "createdBy",
    header: "Oleh",
    width: 160,
    render: (row) => (!row.createdBy || row.createdBy === "system" ? "Sistem" : row.createdBy),
  },
]

/** "Poin Dispo" section on the Admin customer detail: balance, ledger and manual correction. */
export function CustomerPointsSection({ customerId, customerName, canAdjust }: CustomerPointsSectionProps) {
  const [points, setPoints] = useState<AdminCustomerPoints | null>(null)
  const [entries, setEntries] = useState<PointsLedgerEntry[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [summary, page] = await Promise.all([
        fetchCustomerPointsApi(customerId),
        fetchCustomerPointsHistoryApi(customerId, 0, PAGE_SIZE),
      ])
      setPoints(summary)
      setEntries(page.entries)
      setHasMore(page.hasMore)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat Poin Dispo.")
    } finally {
      setLoading(false)
    }
  }, [customerId])

  useEffect(() => {
    void load()
  }, [load])

  const loadMore = async () => {
    setLoading(true)
    try {
      const page = await fetchCustomerPointsHistoryApi(customerId, entries.length, PAGE_SIZE)
      setEntries((cur) => [...cur, ...page.entries])
      setHasMore(page.hasMore)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat riwayat poin.")
    } finally {
      setLoading(false)
    }
  }

  const handleAdjust = async (input: AdminPointsAdjustInput) => {
    setSaving(true)
    try {
      await adjustCustomerPointsApi(customerId, input)
      setAdjustOpen(false)
      toast.success("Koreksi poin tersimpan.")
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan koreksi poin.")
    } finally {
      setSaving(false)
    }
  }

  const stats = points
    ? [
        { label: "Saldo Aktif", value: `${formatPoints(points.activeBalance)} poin`, sub: formatRupiah(Math.max(0, points.activeBalance) * points.pointValueRupiah) },
        { label: "Tertunda", value: `${formatPoints(points.pendingBalance)} poin`, sub: "Aktif setelah jendela retur" },
        {
          label: "Segera Hangus",
          value: points.expiringSoon ? `${formatPoints(points.expiringSoon.points)} poin` : "—",
          sub: points.expiringSoon ? `Pada ${formatDateId(points.expiringSoon.expiresAt)}` : "30 hari ke depan",
        },
        { label: "Total Didapat / Dipakai", value: `${formatPoints(points.lifetimeEarned)} / ${formatPoints(points.lifetimeRedeemed)}`, sub: "Sepanjang waktu" },
      ]
    : []

  return (
    <SectionCard
      title="Poin Dispo"
      subtitle="Saldo dan riwayat poin loyalitas pelanggan. Setiap koreksi manual tercatat beserta admin dan alasannya."
      actions={
        canAdjust && points ? (
          <Button variant="secondary" size="small" onClick={() => setAdjustOpen(true)}>
            <PencilSquare className="w-4 h-4" />
            Koreksi Poin
          </Button>
        ) : null
      }
    >
      {error ? <AdminFeedbackBanner type="error" message={error} onClose={() => setError(null)} /> : null}
      {points && !points.pointsEnabled ? (
        <AdminFeedbackBanner type="info" message="Program poin sedang nonaktif. Saldo tetap tersimpan, tetapi pesanan baru tidak mendapat poin." />
      ) : null}

      {stats.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-lg border border-ui-border-base bg-ui-bg-subtle px-3 py-2.5 flex flex-col gap-0.5">
              <span className="text-xs text-ui-fg-muted">{stat.label}</span>
              <span className="text-sm font-semibold text-ui-fg-base">{stat.value}</span>
              <span className="text-xs text-ui-fg-muted">{stat.sub}</span>
            </div>
          ))}
        </div>
      ) : null}

      <AdminDataTable
        columns={columns}
        rows={entries}
        getRowId={(row) => row.id}
        loading={loading && entries.length === 0}
        loadingRows={3}
        empty={
          <AdminEmptyState
            title="Belum ada riwayat poin"
            description="Poin tercatat setelah pesanan pelanggan lunas, atau melalui Koreksi Poin."
          />
        }
        footer={
          hasMore ? (
            <div className="flex justify-center py-2">
              <Button variant="transparent" size="small" disabled={loading} onClick={() => void loadMore()}>
                {loading ? "Memuat..." : "Muat lebih banyak"}
              </Button>
            </div>
          ) : null
        }
      />

      {canAdjust && points ? (
        <PointsAdjustModal
          open={adjustOpen}
          customerName={customerName}
          activeBalance={points.activeBalance}
          saving={saving}
          onClose={() => setAdjustOpen(false)}
          onConfirm={handleAdjust}
        />
      ) : null}
    </SectionCard>
  )
}
