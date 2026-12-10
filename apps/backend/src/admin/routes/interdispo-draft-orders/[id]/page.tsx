import { Button, toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import { DraftOrderDetailSections } from "../../../components/draft-orders/DraftOrderDetailSections"
import {
  ConvertDraftOrderModal,
  DeleteDraftOrderModal,
  EditDraftInfoModal,
  EditDraftItemsModal,
} from "../../../components/draft-orders/DraftOrderEditModals"
import {
  convertDraftOrderApi,
  deleteDraftOrderApi,
  getDraftOrderApi,
} from "../../../components/draft-orders/draft-order-api"
import {
  getDraftOrderStatusMeta,
  isDraftOrderCompleted,
  resolveDraftCustomerName,
  type DraftOrderRecord,
} from "../../../components/draft-orders/types"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  AdminStatusBadge,
  ArchiveBox,
  ArrowLeft,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  CreditCard,
  DocumentText,
  PencilSquare,
  TrashIcon,
  TruckFast,
} from "../../../components/ui"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah } from "../../../lib/format"
import "../../../styles/interdispo-admin.css"

function DraftOrderDetailContent({ draftId }: { draftId: string }) {
  const [draft, setDraft] = useState<DraftOrderRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [editInfoOpen, setEditInfoOpen] = useState(false)
  const [editItemsOpen, setEditItemsOpen] = useState(false)
  const [convertOpen, setConvertOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const fetchDetail = useCallback(async () => {
    if (!draftId) return
    setLoading(true)
    setLoadError(null)
    try {
      setDraft(await getDraftOrderApi(draftId))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat detail draf pesanan.")
    } finally {
      setLoading(false)
    }
  }, [draftId])

  useEffect(() => {
    void fetchDetail()
  }, [fetchDetail])

  const handleConvert = useCallback(async () => {
    if (!draft) return
    setSubmitting(true)
    try {
      const { orderId } = await convertDraftOrderApi(draft.id)
      setConvertOpen(false)
      toast.success(`Draf ${draft.displayId} berhasil dikonversi menjadi pesanan aktif.`)
      navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(orderId)}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengonversi draf pesanan.")
    } finally {
      setSubmitting(false)
    }
  }, [draft])

  const handleDelete = useCallback(async () => {
    if (!draft) return
    setSubmitting(true)
    try {
      await deleteDraftOrderApi(draft.id)
      setDeleteOpen(false)
      toast.success(`Draf pesanan ${draft.displayId} berhasil dihapus.`)
      navigateAdmin("/app/interdispo-draft-orders")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus draf pesanan.")
    } finally {
      setSubmitting(false)
    }
  }, [draft])

  const statusMeta = getDraftOrderStatusMeta(draft?.status)
  const completed = isDraftOrderCompleted(draft?.status)

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    if (!draft) return []
    const totalUnits = draft.items.reduce((sum, item) => sum + item.quantity, 0)
    return [
      { label: "Total Estimasi", value: formatRupiah(draft.total), sub: `Mata uang ${draft.currency_code}`, icon: <CreditCard className="w-4 h-4" /> },
      { label: "Status Draf", value: statusMeta.label, sub: draft.created_at ? formatDateTimeId(draft.created_at) : "—", icon: <DocumentText className="w-4 h-4" /> },
      { label: "Jumlah Item", value: `${totalUnits} unit`, sub: `${draft.items.length} jenis produk`, icon: <ArchiveBox className="w-4 h-4" /> },
      { label: "Ongkos Kirim", value: formatRupiah(draft.shipping_total), sub: draft.shipping_methods[0]?.name || "Belum ditetapkan", icon: <TruckFast className="w-4 h-4" /> },
    ]
  }, [draft, statusMeta.label])

  const actionGroups = useMemo<AdminActionMenuGroup[]>(() => {
    if (!draft) return []
    return [
      {
        actions: [
          { label: "Edit Informasi Draf", icon: <PencilSquare className="w-4 h-4" />, disabled: completed, onClick: () => setEditInfoOpen(true) },
          { label: "Edit Item Draf", icon: <ArchiveBox className="w-4 h-4" />, disabled: completed, onClick: () => setEditItemsOpen(true) },
          { label: "Buka Tampilan Lanjutan", icon: <ArrowUpRightOnBox className="w-4 h-4" />, onClick: () => navigateAdmin(`/app/draft-orders/${encodeURIComponent(draft.id)}`) },
        ],
      },
      {
        actions: [
          { label: "Hapus Draf", icon: <TrashIcon className="w-4 h-4" />, danger: true, onClick: () => setDeleteOpen(true) },
        ],
      },
    ]
  }, [draft, completed])

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title={draft ? `Draf Pesanan ${draft.displayId}` : "Detail Draf Pesanan"}
        subtitle={draft ? `${resolveDraftCustomerName(draft)} • Dibuat ${formatDateTimeId(draft.created_at)}` : "Memuat rincian draf pesanan..."}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="transparent" size="small" onClick={() => navigateAdmin("/app/interdispo-draft-orders")}>
              <ArrowLeft className="w-4 h-4" />
              Draf Pesanan
            </Button>
            {draft ? (
              <>
                {!completed ? (
                  <Button variant="primary" size="small" onClick={() => setConvertOpen(true)}>
                    <CheckCircleSolid className="w-4 h-4" />
                    Konversi ke Pesanan
                  </Button>
                ) : null}
                <AdminActionMenu ariaLabel="Aksi draf pesanan" groups={actionGroups} />
              </>
            ) : null}
          </div>
        }
      />

      {draft ? (
        <div className="flex flex-wrap items-center gap-2 -mt-2">
          <AdminStatusBadge tone={statusMeta.tone} label={statusMeta.label} />
        </div>
      ) : null}

      {loadError ? <AdminFeedbackBanner type="error" message={loadError} onClose={() => setLoadError(null)} /> : null}

      {loading && !draft ? (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6 flex flex-col gap-3">
          <AdminSkeleton height={24} width="35%" />
          <AdminSkeleton height={16} width="65%" />
          <AdminSkeleton height={16} width="50%" />
        </div>
      ) : draft ? (
        <>
          <AdminKpiStrip items={kpiItems} columns={4} />
          <DraftOrderDetailSections
            draft={draft}
            isCompleted={completed}
            onEditInfo={() => setEditInfoOpen(true)}
            onEditItems={() => setEditItemsOpen(true)}
          />
          <EditDraftInfoModal
            open={editInfoOpen}
            draft={draft}
            onClose={() => setEditInfoOpen(false)}
            onSaved={() => {
              toast.success("Informasi draf pesanan berhasil diperbarui.")
              return fetchDetail()
            }}
          />
          <EditDraftItemsModal
            open={editItemsOpen}
            draft={draft}
            onClose={() => setEditItemsOpen(false)}
            onSaved={() => {
              toast.success("Daftar item draf pesanan berhasil diperbarui.")
              return fetchDetail()
            }}
          />
        </>
      ) : null}

      <ConvertDraftOrderModal open={convertOpen} draft={draft} loading={submitting} onClose={() => setConvertOpen(false)} onConfirm={handleConvert} />
      <DeleteDraftOrderModal open={deleteOpen} displayId={draft?.displayId ?? ""} loading={submitting} onClose={() => setDeleteOpen(false)} onConfirm={handleDelete} />
    </div>
  )
}

export default function InterdispoDraftOrderDetailPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() ?? "" : ""
  return (
    <RoutePermissionGuard requiredPermission="module.orders">
      <DraftOrderDetailContent draftId={params.id || fallbackId} />
    </RoutePermissionGuard>
  )
}
