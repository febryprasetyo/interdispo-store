import { Button, toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  downloadCustomersCsvApi,
  fetchCustomerDetailApi,
  patchCustomerApi,
  triggerCustomerResetPasswordApi,
} from "../../components/customers/customer-api"
import { CustomerEditModal } from "../../components/customers/CustomerEditModal"
import { CustomerListPanel } from "../../components/customers/CustomerListPanel"
import { CustomerStatusModal } from "../../components/customers/CustomerStatusModal"
import { LoyaltyKpiStrip } from "../../components/loyalty/LoyaltyKpiStrip"
import type {
  AdminCustomerCounts,
  AdminCustomerDetailPayload,
  AdminCustomerGroupRef,
  AdminCustomerListItem,
  AdminCustomerSegmentFilter,
  AdminCustomersListResponse,
  AdminCustomerUpdateInput,
  CustomerAccountStatus,
} from "../../components/customers/helpers"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowDownTray,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  ExclamationCircleSolid,
  Users,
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
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeCustomer, setActiveCustomer] = useState<AdminCustomerDetailPayload | null>(null)
  const [modalMode, setModalMode] = useState<"edit" | "status" | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
      setOffset(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const buildQueryParams = useCallback(
    (withPaging: boolean) => {
      const params = new URLSearchParams()
      if (debouncedQuery) params.set("q", debouncedQuery)
      if (segment !== "all") params.set("segment", segment)
      if (groupId !== "all") params.set("group_id", groupId)
      if (withPaging) {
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
      const qs = buildQueryParams(true)
      const res = await rbacFetch(`/admin/interdispo/customers${qs ? `?${qs}` : ""}`)
      const data = (await res.json().catch(() => ({}))) as Partial<AdminCustomersListResponse> & {
        message?: string
      }
      if (!res.ok) throw new Error(data.message ?? "Gagal memuat daftar pelanggan.")
      setCustomers(Array.isArray(data.customers) ? data.customers : [])
      setCounts(data.counts ?? EMPTY_COUNTS)
      setGroups(Array.isArray(data.groups) ? data.groups : [])
      setTotal(typeof data.total === "number" ? data.total : 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar pelanggan.")
    } finally {
      setLoading(false)
    }
  }, [buildQueryParams])

  useEffect(() => {
    void fetchCustomers()
  }, [fetchCustomers])

  const handleExportCsv = async () => {
    setExporting(true)
    try {
      await downloadCustomersCsvApi(buildQueryParams(false))
      toast.success("Data pelanggan berhasil diekspor ke CSV.")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengekspor data pelanggan ke CSV.")
    } finally {
      setExporting(false)
    }
  }

  const openCustomerModal = async (row: AdminCustomerListItem, mode: "edit" | "status") => {
    try {
      const detail = await fetchCustomerDetailApi(row.id)
      setActiveCustomer(detail)
      setModalMode(mode)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat detail pelanggan.")
    }
  }

  const handleSaveCustomer = async (payload: AdminCustomerUpdateInput, successMessage: string) => {
    if (!activeCustomer) return
    setSaving(true)
    try {
      await patchCustomerApi(activeCustomer.id, payload)
      setModalMode(null)
      toast.success(successMessage)
      await fetchCustomers()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memperbarui data pelanggan.")
    } finally {
      setSaving(false)
    }
  }

  const handleResetPassword = async (row: AdminCustomerListItem) => {
    try {
      const data = await triggerCustomerResetPasswordApi(row.id)
      toast.success(data.message ?? `Tautan reset kata sandi dikirim ke ${row.email}.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim tautan reset kata sandi.")
    }
  }

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      { label: "Total Pelanggan", value: counts.all, sub: `${counts.active_30d} aktif 30 hari`, icon: <Users className="w-4 h-4" /> },
      { label: "Member Terdaftar", value: counts.members, sub: "Memiliki akun login", icon: <CheckCircleSolid className="w-4 h-4" /> },
      { label: "Pembeli Guest", value: counts.guests, sub: "Checkout tanpa akun", icon: <ClockSolid className="w-4 h-4" /> },
      { label: "Akun Ditangguhkan", value: counts.suspended, sub: "Diblokir oleh admin", icon: <ExclamationCircleSolid className="w-4 h-4" /> },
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
              <Button variant="secondary" size="small" isLoading={exporting} disabled={loading} onClick={() => void handleExportCsv()}>
                <ArrowDownTray className="w-4 h-4" />
                Ekspor CSV
              </Button>
            ) : null}
            <Button variant="secondary" size="small" isLoading={loading} onClick={() => void fetchCustomers()}>
              <ArrowPath className="w-4 h-4" />
              Muat Ulang
            </Button>
          </div>
        }
      />

      {error ? <AdminFeedbackBanner type="error" message={error} onClose={() => setError(null)} /> : null}
      <AdminKpiStrip items={kpiItems} loading={loading && customers.length === 0} columns={4} />
      <LoyaltyKpiStrip />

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
        onEditCustomer={(row) => void openCustomerModal(row, "edit")}
        onToggleStatus={(row) => void openCustomerModal(row, "status")}
        onResetPassword={(row) => void handleResetPassword(row)}
      />

      <CustomerEditModal
        open={modalMode === "edit"}
        customer={activeCustomer}
        saving={saving}
        onClose={() => setModalMode(null)}
        onSubmit={(payload) => handleSaveCustomer(payload, "Data dan grup pelanggan berhasil diperbarui.")}
      />

      <CustomerStatusModal
        open={modalMode === "status"}
        customer={activeCustomer}
        saving={saving}
        onClose={() => setModalMode(null)}
        onConfirm={(nextStatus: CustomerAccountStatus, suspendedReason: string | null) =>
          handleSaveCustomer(
            { account_status: nextStatus, suspended_reason: suspendedReason },
            nextStatus === "suspended" ? "Akun pelanggan berhasil dinonaktifkan." : "Akun pelanggan berhasil diaktifkan kembali."
          )
        }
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
