import { Button } from "@medusajs/ui"
import { useMemo, useState } from "react"
import {
  CreateEditPriceListModal,
  DeletePriceListModal,
} from "../../components/price-lists/PriceListModals"
import { PriceListPanel } from "../../components/price-lists/PriceListPanel"
import type {
  PriceListMutationInput,
  PriceListRecord,
} from "../../components/price-lists/types"
import { usePriceLists } from "../../components/price-lists/use-price-lists"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminActionMenu,
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowPath,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  ClockSolid,
  CreditCard,
  Plus,
  Tag,
} from "../../components/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import "../../styles/interdispo-admin.css"

const PAGE_LIMIT = 20

function InterdispoPriceListsContent() {
  const {
    priceLists,
    total,
    offset,
    limit,
    statusFilter,
    searchQuery,
    loading,
    saving,
    error,
    kpi,
    setOffset,
    setStatusFilter,
    setSearchQuery,
    clearError,
    refresh,
    createPriceList,
    updatePriceList,
    deletePriceList,
  } = usePriceLists(PAGE_LIMIT)

  const [formOpen, setFormOpen] = useState(false)
  const [editingPriceList, setEditingPriceList] = useState<PriceListRecord | null>(null)
  const [deletingPriceList, setDeletingPriceList] = useState<PriceListRecord | null>(null)

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Total Daftar Harga",
        value: kpi.totalPriceLists,
        sub: "Skema harga khusus terdaftar",
        icon: <Tag className="w-4 h-4" />,
      },
      {
        label: "Aktif",
        value: kpi.activeCount,
        sub: "Sedang berlaku di halaman ini",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Draft",
        value: kpi.draftCount,
        sub: "Belum diaktifkan",
        icon: <ClockSolid className="w-4 h-4" />,
      },
      {
        label: "Total Harga Khusus",
        value: kpi.totalSpecialPrices,
        sub: "Aturan harga varian di halaman ini",
        icon: <CreditCard className="w-4 h-4" />,
      },
    ],
    [kpi]
  )

  const handleOpenCreate = () => {
    setEditingPriceList(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (record: PriceListRecord) => {
    setEditingPriceList(record)
    setFormOpen(true)
  }

  const handleSubmitForm = async (input: PriceListMutationInput) => {
    const result = editingPriceList
      ? await updatePriceList(editingPriceList.id, input)
      : await createPriceList(input)
    if (result) {
      setFormOpen(false)
      setEditingPriceList(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingPriceList) return
    const ok = await deletePriceList(deletingPriceList)
    if (ok) {
      setDeletingPriceList(null)
    }
  }

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title="Daftar Harga"
        subtitle="Kelola daftar harga khusus, diskon berkala, dan tarif override untuk varian produk medis."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="small"
              isLoading={loading}
              onClick={() => void refresh()}
            >
              <ArrowPath className="w-4 h-4" />
              Muat Ulang
            </Button>
            <Button variant="primary" size="small" onClick={handleOpenCreate}>
              <Plus className="w-4 h-4" />
              Buat Daftar Harga
            </Button>
            <AdminActionMenu
              ariaLabel="Aksi lainnya daftar harga"
              groups={[
                {
                  actions: [
                    {
                      label: "Buka Tampilan Lanjutan",
                      icon: <ArrowUpRightOnBox className="w-4 h-4" />,
                      onClick: () => navigateAdmin("/app/price-lists"),
                    },
                  ],
                },
              ]}
            />
          </div>
        }
      />

      {error ? (
        <AdminFeedbackBanner type="error" message={error} onClose={clearError} />
      ) : null}

      <AdminKpiStrip
        items={kpiItems}
        loading={loading && priceLists.length === 0}
        columns={4}
      />

      <PriceListPanel
        priceLists={priceLists}
        total={total}
        offset={offset}
        limit={limit}
        loading={loading}
        searchQuery={searchQuery}
        statusFilter={statusFilter}
        onSearchChange={setSearchQuery}
        onStatusFilterChange={setStatusFilter}
        onOffsetChange={setOffset}
        onCreatePriceList={handleOpenCreate}
        onEditPriceList={handleOpenEdit}
        onDeletePriceList={(record) => setDeletingPriceList(record)}
      />

      <CreateEditPriceListModal
        open={formOpen}
        priceList={editingPriceList}
        saving={saving}
        onClose={() => {
          setFormOpen(false)
          setEditingPriceList(null)
        }}
        onSubmit={handleSubmitForm}
      />

      <DeletePriceListModal
        open={Boolean(deletingPriceList)}
        priceList={deletingPriceList}
        saving={saving}
        onClose={() => setDeletingPriceList(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default function InterdispoPriceListsPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.promotions">
      <InterdispoPriceListsContent />
    </RoutePermissionGuard>
  )
}
