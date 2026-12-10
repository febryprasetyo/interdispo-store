import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button } from "@medusajs/ui"
import { type ComponentType, useMemo, useState } from "react"
import { DraftOrderListPanel } from "../../components/draft-orders/DraftOrderListPanel"
import { type DraftOrderRecord, resolveDraftCustomerName } from "../../components/draft-orders/types"
import { useDraftOrders } from "../../components/draft-orders/use-draft-orders"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminModal,
  AdminPageHeader,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  ConfirmDeleteModal,
  CreditCard,
  DocumentText,
  Plus,
} from "../../components/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatRupiah } from "../../lib/format"
import "../../styles/interdispo-admin.css"

export const config = defineRouteConfig({
  label: "Draf Pesanan",
  icon: DocumentText as ComponentType,
})

function InterdispoDraftOrdersContent() {
  const {
    paginatedDraftOrders,
    filteredTotal,
    limit,
    offset,
    segment,
    searchQuery,
    loading,
    mutating,
    error,
    feedback,
    kpiMetrics,
    setSearchQuery,
    setSegment,
    setOffset,
    clearError,
    clearFeedback,
    refresh,
    convertDraft,
    deleteDraft,
  } = useDraftOrders()

  const [convertTarget, setConvertTarget] = useState<DraftOrderRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DraftOrderRecord | null>(null)

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Total Draf",
        value: kpiMetrics.total,
        sub: `${kpiMetrics.completed} telah dikonversi`,
        icon: <DocumentText className="w-4 h-4" />,
      },
      {
        label: "Draf Aktif",
        value: kpiMetrics.open,
        sub: "Siap ditinjau atau dikonversi",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Estimasi Nilai Draf",
        value: formatRupiah(kpiMetrics.estimatedValue),
        sub: "Akumulasi draf aktif",
        icon: <CreditCard className="w-4 h-4" />,
      },
      {
        label: "Draf 7 Hari Terakhir",
        value: kpiMetrics.last7Days,
        sub: "Dibuat dalam 7 hari terakhir",
        icon: <ClockSolid className="w-4 h-4" />,
      },
    ],
    [kpiMetrics]
  )

  const handleConfirmConvert = async () => {
    if (!convertTarget) return
    const orderId = await convertDraft(convertTarget)
    setConvertTarget(null)
    if (orderId) {
      navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(orderId)}`)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const ok = await deleteDraft(deleteTarget)
    if (ok) {
      setDeleteTarget(null)
    }
  }

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title="Draf Pesanan"
        subtitle="Kelola penawaran pesanan manual, ubah item atau alamat, dan konversi menjadi pesanan aktif."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="small"
              isLoading={loading}
              onClick={() => void refresh()}
            >
              <ArrowPath className="w-4 h-4" />
              Muat Ulang
            </Button>
            <Button
              variant="primary"
              size="small"
              onClick={() => navigateAdmin("/app/interdispo-draft-orders/new")}
            >
              <Plus className="w-4 h-4" />
              Buat Draf Pesanan
            </Button>
          </div>
        }
      />

      {error ? (
        <AdminFeedbackBanner type="error" message={error} onClose={clearError} />
      ) : null}

      {feedback ? (
        <AdminFeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={clearFeedback}
        />
      ) : null}

      <AdminKpiStrip
        items={kpiItems}
        loading={loading && kpiMetrics.total === 0}
        columns={4}
      />

      <DraftOrderListPanel
        draftOrders={paginatedDraftOrders}
        total={filteredTotal}
        offset={offset}
        limit={limit}
        loading={loading}
        segment={segment}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSegmentChange={setSegment}
        onOffsetChange={setOffset}
        onRequestConvert={setConvertTarget}
        onRequestDelete={setDeleteTarget}
      />

      <AdminModal
        open={Boolean(convertTarget)}
        onClose={() => !mutating && setConvertTarget(null)}
        closeDisabled={mutating}
        size="md"
        title="Konversi Draf ke Pesanan?"
        subtitle={
          convertTarget
            ? `Draf ${convertTarget.displayId} akan diubah menjadi pesanan aktif.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              size="small"
              disabled={mutating}
              onClick={() => setConvertTarget(null)}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="small"
              isLoading={mutating}
              onClick={() => void handleConfirmConvert()}
            >
              Ya, Konversi ke Pesanan
            </Button>
          </>
        }
      >
        {convertTarget ? (
          <p className="text-[13px] leading-5 text-ui-fg-subtle">
            Pelanggan:{" "}
            <span className="font-semibold text-ui-fg-base">
              {resolveDraftCustomerName(convertTarget)}
            </span>{" "}
            dengan estimasi total{" "}
            <span className="font-mono font-semibold text-ui-fg-base">
              {formatRupiah(convertTarget.total)}
            </span>
            . Setelah dikonversi, Anda akan diarahkan ke halaman detail pesanan aktif.
          </p>
        ) : null}
      </AdminModal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => !mutating && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={mutating}
        loadingLabel="Menghapus Draf..."
        title="Hapus Draf Pesanan?"
        confirmLabel="Ya, Hapus Draf"
        description={
          deleteTarget ? (
            <>
              Draf{" "}
              <span className="font-mono font-semibold text-ui-fg-base">
                {deleteTarget.displayId}
              </span>{" "}
              milik{" "}
              <span className="font-semibold text-ui-fg-base">
                {resolveDraftCustomerName(deleteTarget)}
              </span>{" "}
              akan dihapus secara permanen dan tidak dapat dipulihkan.
            </>
          ) : null
        }
      />
    </div>
  )
}

export default function InterdispoDraftOrdersPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.orders">
      <InterdispoDraftOrdersContent />
    </RoutePermissionGuard>
  )
}
