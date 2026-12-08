import { Button } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import type {
  AdminCustomerCounts,
  AdminCustomerGroupRef,
  AdminCustomerListItem,
  AdminCustomerSegmentFilter,
  AdminCustomersListResponse,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { CustomerListPanel } from "../../components/customers/CustomerListPanel"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import { UsersIcon } from "../../components/sidebar/sidebar-icons"
import {
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  DownloadIcon,
  ExclamationCircleSolid,
} from "../../components/ui"
import { rbacFetch, useAdminAccess } from "../../lib/admin-access"
import "../../styles/interdispo-admin.css"

const EMPTY_COUNTS: AdminCustomerCounts = {
  all: 0,
  members: 0,
  guests: 0,
  suspended: 0,
  active_30d: 0,
}

const PAGE_LIMIT = 50

function InterdispoCustomersContent() {
  const { can } = useAdminAccess()
  const canExportCsv = can("action.export_csv")

  const [customers, setCustomers] = useState<AdminCustomerListItem[]>([])
  const [counts, setCounts] = useState<AdminCustomerCounts>(EMPTY_COUNTS)
  const [groups, setGroups] = useState<AdminCustomerGroupRef[]>([])
  const [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)

  const [segment, setSegment] = useState<AdminCustomerSegmentFilter>("all")
  const [groupId, setGroupId] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")

  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
      setOffset(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const buildQueryString = useCallback(
    (includePaging: boolean) => {
      const params = new URLSearchParams()
      if (debouncedQuery) params.set("q", debouncedQuery)
      if (segment !== "all") params.set("segment", segment)
      if (groupId !== "all") params.set("group_id", groupId)
      if (includePaging) {
        params.set("limit", String(PAGE_LIMIT))
        params.set("offset", String(offset))
      }
      return params.toString()
    },
    [debouncedQuery, segment, groupId, offset]
  )

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const qs = buildQueryString(true)
      const res = await rbacFetch(`/admin/interdispo/customers${qs ? `?${qs}` : ""}`)
      const data = (await res.json().catch(() => ({}))) as Partial<AdminCustomersListResponse> & {
        message?: string
      }
      if (!res.ok) {
        throw new Error(data.message ?? "Gagal memuat daftar pelanggan.")
      }
      setCustomers(Array.isArray(data.customers) ? data.customers : [])
      setCounts(data.counts ?? EMPTY_COUNTS)
      setGroups(Array.isArray(data.groups) ? data.groups : [])
      setTotal(typeof data.total === "number" ? data.total : 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar pelanggan.")
    } finally {
      setLoading(false)
    }
  }, [buildQueryString])

  useEffect(() => {
    void fetchCustomers()
  }, [fetchCustomers])

  const handleExportCsv = async () => {
    if (!canExportCsv || exporting) return
    setExporting(true)
    setError(null)
    try {
      const qs = buildQueryString(false)
      const res = await rbacFetch(`/admin/interdispo/customers/export${qs ? `?${qs}` : ""}`)
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { message?: string }
        throw new Error(errJson.message ?? "Gagal mengekspor data pelanggan ke CSV.")
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `pelanggan-interdispo-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengekspor data pelanggan ke CSV.")
    } finally {
      setExporting(false)
    }
  }

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Total Pelanggan",
        value: counts.all,
        sub: `${counts.active_30d} aktif belanja 30 hari terakhir`,
        icon: <UsersIcon />,
      },
      {
        label: "Member Terdaftar",
        value: counts.members,
        sub: "Memiliki akun login Storefront",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Pembeli Guest",
        value: counts.guests,
        sub: "Checkout tanpa akun terdaftar",
        icon: <ClockSolid className="w-4 h-4" />,
      },
      {
        label: "Akun Ditangguhkan",
        value: counts.suspended,
        sub: "Diblokir sementara oleh admin",
        icon: <ExclamationCircleSolid className="w-4 h-4" />,
      },
    ],
    [counts]
  )

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title="Daftar Pelanggan"
        subtitle="Kelola pelanggan Member & Guest Storefront, grup pelanggan, status akun, serta kontak WhatsApp."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canExportCsv ? (
              <Button
                variant="secondary"
                size="small"
                onClick={() => void handleExportCsv()}
                disabled={exporting || loading}
              >
                <DownloadIcon className="w-3.5 h-3.5" />
                {exporting ? "Mengekspor..." : "Ekspor CSV"}
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="small"
              onClick={() => void fetchCustomers()}
              disabled={loading}
            >
              <ArrowPath className="w-3.5 h-3.5" />
              Muat Ulang
            </Button>
          </div>
        }
      />

      {error ? (
        <AdminFeedbackBanner type="error" message={error} onClose={() => setError(null)} />
      ) : null}

      <AdminKpiStrip items={kpiItems} loading={loading && customers.length === 0} columns={4} />

      <CustomerListPanel
        customers={customers}
        groups={groups}
        total={total}
        offset={offset}
        limit={PAGE_LIMIT}
        loading={loading}
        segment={segment}
        groupId={groupId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSegmentChange={(next) => {
          setSegment(next)
          setOffset(0)
        }}
        onGroupChange={(nextGroup) => {
          setGroupId(nextGroup)
          setOffset(0)
        }}
        onOffsetChange={setOffset}
      />
    </div>
  )
}

export default function InterdispoCustomersPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.customers">
      <InterdispoCustomersContent />
    </RoutePermissionGuard>
  )
}
