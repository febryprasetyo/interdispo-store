import { Button } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import type {
  AdminCustomerDetailPayload,
  AdminCustomerUpdateInput,
  CustomerAccountStatus,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import {
  CustomerDetailSections,
  CustomerProfileOverviewCard,
} from "../../../components/customers/CustomerDetailSections"
import { CustomerEditModal } from "../../../components/customers/CustomerEditModal"
import { CustomerStatusModal } from "../../../components/customers/CustomerStatusModal"
import { buildWhatsAppUrl } from "../../../components/customers/helpers"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  ArrowLeftIcon,
  ArrowPath,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  CreditCard,
  EditIcon,
  MapPin,
  ShieldCheck,
} from "../../../components/ui"
import { rbacFetch } from "../../../lib/admin-access"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { formatRupiah } from "../../../lib/format"
import "../../../styles/interdispo-admin.css"

function CustomerDetailContent({ customerId }: { customerId: string }) {
  const [customer, setCustomer] = useState<AdminCustomerDetailPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sendingReset, setSendingReset] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)

  const fetchDetail = useCallback(async () => {
    if (!customerId) return
    setLoading(true)
    try {
      const res = await rbacFetch(`/admin/interdispo/customers/${encodeURIComponent(customerId)}`)
      const data = (await res.json().catch(() => ({}))) as {
        customer?: AdminCustomerDetailPayload
        message?: string
      }
      if (!res.ok || !data.customer) {
        throw new Error(data.message ?? "Gagal memuat detail pelanggan.")
      }
      setCustomer(data.customer)
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal memuat detail pelanggan.",
      })
    } finally {
      setLoading(false)
    }
  }, [customerId])

  useEffect(() => {
    void fetchDetail()
  }, [fetchDetail])

  const handleUpdate = async (payload: AdminCustomerUpdateInput) => {
    if (!customer) return
    setSaving(true)
    setFeedback(null)
    try {
      const res = await rbacFetch(
        `/admin/interdispo/customers/${encodeURIComponent(customer.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      )
      const data = (await res.json().catch(() => ({}))) as {
        customer?: AdminCustomerDetailPayload
        message?: string
      }
      if (!res.ok || !data.customer) {
        throw new Error(data.message ?? "Gagal memperbarui data pelanggan.")
      }
      setCustomer(data.customer)
      setEditOpen(false)
      setStatusOpen(false)
      setFeedback({ type: "success", message: "Data pelanggan berhasil diperbarui." })
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal memperbarui data pelanggan.",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleStatusConfirm = async (
    nextStatus: CustomerAccountStatus,
    suspendedReason: string | null
  ) => {
    await handleUpdate({ account_status: nextStatus, suspended_reason: suspendedReason })
  }

  const handleSendPasswordReset = async () => {
    if (!customer || sendingReset) return
    setSendingReset(true)
    setFeedback(null)
    try {
      const res = await rbacFetch(
        `/admin/interdispo/customers/${encodeURIComponent(customer.id)}/reset-password`,
        { method: "POST" }
      )
      const data = (await res.json().catch(() => ({}))) as { message?: string }
      if (!res.ok) {
        throw new Error(data.message ?? "Gagal mengirim tautan reset kata sandi.")
      }
      setFeedback({
        type: "success",
        message: data.message ?? `Tautan reset kata sandi telah dikirim ke ${customer.email}.`,
      })
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal mengirim tautan reset kata sandi.",
      })
    } finally {
      setSendingReset(false)
    }
  }

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    if (!customer) return []
    return [
      {
        label: "Total Belanja",
        value: formatRupiah(customer.total_spent),
        sub: "Akumulasi pesanan lunas",
        icon: <CreditCard className="w-4 h-4" />,
      },
      {
        label: "Jumlah Pesanan",
        value: `${customer.paid_orders_count} / ${customer.orders_count}`,
        sub: "Lunas / Total transaksi",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Alamat Tersimpan",
        value: customer.addresses_count,
        sub: "Buku alamat pengiriman",
        icon: <MapPin className="w-4 h-4" />,
      },
      {
        label: "Klaim Retur",
        value: customer.return_claims_count,
        sub: "Riwayat pengajuan retur",
        icon: <ShieldCheck className="w-4 h-4" />,
      },
    ]
  }, [customer])

  const waUrl = buildWhatsAppUrl(customer?.whatsapp_e164)

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title={customer ? customer.full_name : "Detail Pelanggan"}
        subtitle={customer ? customer.email || customer.id : "Memuat profil pelanggan..."}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="small"
              onClick={() => navigateAdmin("/app/interdispo-customers")}
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              Kembali
            </Button>
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-ui-border-base bg-ui-bg-base px-3 text-xs font-medium text-ui-fg-base hover:bg-ui-bg-base-hover"
              >
                Chat WhatsApp
                <ArrowUpRightOnBox className="w-3.5 h-3.5" />
              </a>
            ) : null}
            {customer ? (
              <>
                <Button variant="secondary" size="small" onClick={() => setEditOpen(true)}>
                  <EditIcon className="w-3.5 h-3.5" />
                  Edit Profil &amp; Grup
                </Button>
                {customer.has_account && customer.account_status === "active" ? (
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => void handleSendPasswordReset()}
                    disabled={sendingReset}
                  >
                    <ArrowPath className="w-3.5 h-3.5" />
                    {sendingReset ? "Mengirim..." : "Kirim Tautan Reset Sandi"}
                  </Button>
                ) : null}
                <Button
                  variant={customer.account_status === "suspended" ? "primary" : "danger"}
                  size="small"
                  onClick={() => setStatusOpen(true)}
                >
                  {customer.account_status === "suspended"
                    ? "Aktifkan Akun"
                    : "Nonaktifkan Akun"}
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      {feedback ? (
        <AdminFeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      ) : null}

      {loading && !customer ? (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6 flex flex-col gap-3">
          <AdminSkeleton height={24} width="40%" />
          <AdminSkeleton height={16} width="70%" />
          <AdminSkeleton height={16} width="55%" />
        </div>
      ) : customer ? (
        <>
          <AdminKpiStrip items={kpiItems} columns={4} />
          <CustomerProfileOverviewCard customer={customer} />
          <CustomerDetailSections customer={customer} />
        </>
      ) : null}

      <CustomerEditModal
        open={editOpen}
        customer={customer}
        saving={saving}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
      />

      <CustomerStatusModal
        open={statusOpen}
        customer={customer}
        saving={saving}
        onClose={() => setStatusOpen(false)}
        onConfirm={handleStatusConfirm}
      />
    </div>
  )
}

export default function InterdispoCustomerDetailPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId =
    typeof window !== "undefined"
      ? window.location.pathname.split("/").filter(Boolean).pop() ?? ""
      : ""
  const customerId = params.id || fallbackId

  return (
    <RoutePermissionGuard requiredPermission="module.customers">
      <CustomerDetailContent customerId={customerId} />
    </RoutePermissionGuard>
  )
}
