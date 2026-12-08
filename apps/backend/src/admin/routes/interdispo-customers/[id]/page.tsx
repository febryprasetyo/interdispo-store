import { Button, toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import {
  eraseCustomerDataApi,
  fetchCustomerDetailApi,
  patchCustomerApi,
  triggerCustomerResetPasswordApi,
} from "../../../components/customers/customer-api"
import {
  CustomerDetailSections,
  CustomerProfileOverviewCard,
} from "../../../components/customers/CustomerDetailSections"
import { CustomerEditModal } from "../../../components/customers/CustomerEditModal"
import { CustomerEraseModal } from "../../../components/customers/CustomerEraseModal"
import { CustomerStatusModal } from "../../../components/customers/CustomerStatusModal"
import { CustomerPointsSection } from "../../../components/loyalty/CustomerPointsSection"
import {
  type AdminCustomerDetailPayload,
  type AdminCustomerUpdateInput,
  type CustomerAccountStatus,
  buildWhatsAppUrl,
} from "../../../components/customers/helpers"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  ArrowLeft,
  ChatBubbleLeftRight,
  CheckCircleSolid,
  CreditCard,
  Key,
  LockClosedSolid,
  LockOpenSolid,
  MapPin,
  PencilSquare,
  ShieldCheck,
  Trash,
} from "../../../components/ui"
import { useAdminAccess } from "../../../lib/admin-access"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { formatRupiah } from "../../../lib/format"
import "../../../styles/interdispo-admin.css"

function CustomerDetailContent({ customerId }: { customerId: string }) {
  const [customer, setCustomer] = useState<AdminCustomerDetailPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sendingReset, setSendingReset] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)
  const [eraseOpen, setEraseOpen] = useState(false)
  const { can } = useAdminAccess()
  const canErase = can("action.erase_customer_data")
  const canAdjustPoints = can("action.adjust_points")

  const fetchDetail = useCallback(async () => {
    if (!customerId) return
    setLoading(true)
    setLoadError(null)
    try {
      setCustomer(await fetchCustomerDetailApi(customerId))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat detail pelanggan.")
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
    try {
      const updated = await patchCustomerApi(customer.id, payload)
      setCustomer(updated)
      setEditOpen(false)
      toast.success("Data pelanggan berhasil diperbarui.")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan perubahan pelanggan.")
    } finally {
      setSaving(false)
    }
  }

  const handleStatusConfirm = async (
    nextStatus: CustomerAccountStatus,
    suspendedReason: string | null
  ) => {
    if (!customer) return
    setSaving(true)
    try {
      const updated = await patchCustomerApi(customer.id, {
        account_status: nextStatus,
        suspended_reason: suspendedReason,
      })
      setCustomer(updated)
      setStatusOpen(false)
      toast.success(
        nextStatus === "suspended"
          ? "Akun pelanggan berhasil dinonaktifkan."
          : "Akun pelanggan berhasil diaktifkan kembali."
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah status akun pelanggan.")
    } finally {
      setSaving(false)
    }
  }

  const handleErase = async (payload: { confirmEmail: string; reason: string }) => {
    if (!customer) return
    setSaving(true)
    try {
      await eraseCustomerDataApi(customer.id, payload)
      setEraseOpen(false)
      toast.success("Data pribadi pelanggan telah dianonimkan.")
      navigateAdmin("/app/interdispo-customers")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus data pribadi pelanggan.")
    } finally {
      setSaving(false)
    }
  }

  const handleSendPasswordReset = useCallback(async () => {
    if (!customer) return
    setSendingReset(true)
    try {
      const data = await triggerCustomerResetPasswordApi(customer.id)
      toast.success(data.message ?? `Tautan reset kata sandi telah dikirim ke ${customer.email}.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim tautan reset kata sandi.")
    } finally {
      setSendingReset(false)
    }
  }, [customer])

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    if (!customer) return []
    return [
      { label: "Total Belanja", value: formatRupiah(customer.total_spent), sub: "Akumulasi pesanan lunas", icon: <CreditCard className="w-4 h-4" /> },
      { label: "Jumlah Pesanan", value: `${customer.paid_orders_count} / ${customer.orders_count}`, sub: "Lunas / Total transaksi", icon: <CheckCircleSolid className="w-4 h-4" /> },
      { label: "Alamat Tersimpan", value: customer.addresses_count, sub: "Buku alamat pengiriman", icon: <MapPin className="w-4 h-4" /> },
      { label: "Klaim Retur", value: customer.return_claims_count, sub: "Riwayat pengajuan retur", icon: <ShieldCheck className="w-4 h-4" /> },
    ]
  }, [customer])

  const actionGroups = useMemo<AdminActionMenuGroup[]>(() => {
    if (!customer) return []
    const waUrl = buildWhatsAppUrl(customer.whatsapp_e164)
    const isSuspended = customer.account_status === "suspended"
    return [
      {
        actions: [
          { label: "Edit Profil & Grup", icon: <PencilSquare className="w-4 h-4" />, onClick: () => setEditOpen(true) },
          ...(waUrl ? [{ label: "Chat WhatsApp", icon: <ChatBubbleLeftRight className="w-4 h-4" />, href: waUrl, external: true }] : []),
          ...(customer.has_account && !isSuspended
            ? [{ label: sendingReset ? "Mengirim Tautan..." : "Kirim Tautan Reset Sandi", icon: <Key className="w-4 h-4" />, disabled: sendingReset, onClick: () => void handleSendPasswordReset() }]
            : []),
        ],
      },
      {
        actions: [
          {
            label: isSuspended ? "Aktifkan Akun" : "Nonaktifkan Akun",
            icon: isSuspended ? <LockOpenSolid className="w-4 h-4" /> : <LockClosedSolid className="w-4 h-4" />,
            danger: !isSuspended,
            onClick: () => setStatusOpen(true),
          },
          ...(canErase
            ? [{ label: "Hapus Data Pribadi (UU PDP)", icon: <Trash className="w-4 h-4" />, danger: true, onClick: () => setEraseOpen(true) }]
            : []),
        ],
      },
    ]
  }, [customer, sendingReset, handleSendPasswordReset, canErase])

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title={customer ? customer.full_name : "Detail Pelanggan"}
        subtitle={customer ? customer.email || customer.id : "Memuat profil pelanggan..."}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="transparent" size="small" onClick={() => navigateAdmin("/app/interdispo-customers")}>
              <ArrowLeft className="w-4 h-4" />
              Pelanggan
            </Button>
            {customer ? (
              <>
                <Button variant="secondary" size="small" onClick={() => setEditOpen(true)}>
                  <PencilSquare className="w-4 h-4" />
                  Edit
                </Button>
                <AdminActionMenu ariaLabel="Aksi pelanggan" groups={actionGroups} />
              </>
            ) : null}
          </div>
        }
      />

      {loadError ? <AdminFeedbackBanner type="error" message={loadError} onClose={() => setLoadError(null)} /> : null}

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
          {customer.has_account ? (
            <CustomerPointsSection customerId={customer.id} customerName={customer.full_name} canAdjust={canAdjustPoints} />
          ) : null}
          <CustomerDetailSections customer={customer} />
        </>
      ) : null}

      <CustomerEditModal open={editOpen} customer={customer} saving={saving} onClose={() => setEditOpen(false)} onSubmit={handleUpdate} />
      <CustomerStatusModal open={statusOpen} customer={customer} saving={saving} onClose={() => setStatusOpen(false)} onConfirm={handleStatusConfirm} />
      {canErase ? <CustomerEraseModal open={eraseOpen} customer={customer} saving={saving} onClose={() => setEraseOpen(false)} onConfirm={handleErase} /> : null}
    </div>
  )
}

export default function InterdispoCustomerDetailPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId =
    typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() ?? "" : ""
  const customerId = params.id || fallbackId

  return (
    <RoutePermissionGuard requiredPermission="module.customers">
      <CustomerDetailContent customerId={customerId} />
    </RoutePermissionGuard>
  )
}
