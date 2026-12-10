import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, toast } from "@medusajs/ui"
import { type ComponentType, useMemo, useState } from "react"
import {
  createReservationApi,
  deleteReservationApi,
  updateReservationApi,
} from "../../components/inventory/inventory-api"
import { InventoryListPanel } from "../../components/inventory/InventoryListPanel"
import {
  CreateInventoryItemModal,
  DeleteInventoryItemModal,
  QuickAdjustStockModal,
} from "../../components/inventory/InventoryModals"
import { ReservationListPanel } from "../../components/inventory/ReservationListPanel"
import {
  CreateEditReservationModal,
  DeleteReservationModal,
} from "../../components/inventory/ReservationModals"
import {
  type CreateReservationInput,
  formatInventoryNumber,
  type InventoryItemRecord,
  type ReservationRecord,
  type UpdateReservationInput,
} from "../../components/inventory/types"
import { useInventory } from "../../components/inventory/use-inventory"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSegmentedControl,
  ArchiveBox,
  ArrowPath,
  CubeSolid,
  ExclamationCircleSolid,
  LockClosedSolid,
  Plus,
} from "../../components/ui"
import { useAdminAccess } from "../../lib/admin-access"
import "../../styles/interdispo-admin.css"

type InventoryTab = "skus" | "reservations"

export const config = defineRouteConfig({
  label: "Stok Gudang",
  icon: ArchiveBox as ComponentType,
})

function InterdispoInventoryContent() {
  const { can } = useAdminAccess()
  const canAdjustInventory = can("action.adjust_inventory")
  const inv = useInventory()

  const [activeTab, setActiveTab] = useState<InventoryTab>("skus")
  const [createSkuOpen, setCreateSkuOpen] = useState(false)
  const [adjustTarget, setAdjustTarget] = useState<InventoryItemRecord | null>(null)
  const [deleteSkuTarget, setDeleteSkuTarget] = useState<InventoryItemRecord | null>(null)

  const [resModalOpen, setResModalOpen] = useState(false)
  const [editingRes, setEditingRes] = useState<ReservationRecord | null>(null)
  const [deleteResTarget, setDeleteResTarget] = useState<ReservationRecord | null>(null)
  const [submittingRes, setSubmittingRes] = useState(false)

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      { label: "Total SKU", value: formatInventoryNumber(inv.kpis.totalSkus), sub: `${inv.stockLocations.length} lokasi gudang aktif`, icon: <ArchiveBox className="w-4 h-4" /> },
      { label: "Total Unit Tersedia", value: formatInventoryNumber(inv.kpis.totalAvailable), sub: "Unit bebas siap dikirim", icon: <CubeSolid className="w-4 h-4" /> },
      { label: "Total Direservasi", value: formatInventoryNumber(inv.kpis.totalReserved), sub: `${inv.reservations.length} reservasi tercatat`, icon: <LockClosedSolid className="w-4 h-4" /> },
      { label: "Stok Kritis (< 20)", value: formatInventoryNumber(inv.kpis.criticalCount), sub: "SKU perlu segera diisi ulang", icon: <ExclamationCircleSolid className="w-4 h-4" /> },
    ],
    [inv.kpis, inv.stockLocations.length, inv.reservations.length]
  )

  const tabOptions = useMemo(
    () => [
      { value: "skus" as const, label: `Daftar SKU & Stok (${inv.items.length})` },
      { value: "reservations" as const, label: `Reservasi Stok (${inv.reservations.length})` },
    ],
    [inv.items.length, inv.reservations.length]
  )

  const runReservationAction = async (fn: () => Promise<void>, successMsg: string, fallbackErr: string) => {
    setSubmittingRes(true)
    try {
      await fn()
      toast.success(successMsg)
      await inv.reload()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : fallbackErr)
    } finally {
      setSubmittingRes(false)
    }
  }

  const handleCreateReservation = (payload: CreateReservationInput) =>
    runReservationAction(async () => { await createReservationApi(payload); setResModalOpen(false) }, "Reservasi stok berhasil dibuat.", "Gagal membuat reservasi stok.")

  const handleUpdateReservation = (id: string, payload: UpdateReservationInput) =>
    runReservationAction(async () => { await updateReservationApi(id, payload); setResModalOpen(false); setEditingRes(null) }, "Reservasi stok berhasil diperbarui.", "Gagal memperbarui reservasi stok.")

  const handleDeleteReservation = () => {
    if (!deleteResTarget) return
    void runReservationAction(async () => { await deleteReservationApi(deleteResTarget.id); setDeleteResTarget(null) }, "Reservasi stok berhasil dihapus.", "Gagal menghapus reservasi stok.")
  }

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title="Stok Gudang"
        subtitle="Pantau ketersediaan SKU, penyesuaian stok lintas gudang, dan alokasi reservasi."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="small" isLoading={inv.loading} onClick={() => void inv.reload()}>
              <ArrowPath className="w-4 h-4" />
              Muat Ulang
            </Button>
            {canAdjustInventory ? (
              <Button
                variant="primary"
                size="small"
                onClick={() => {
                  if (activeTab === "skus") {
                    setCreateSkuOpen(true)
                  } else {
                    setEditingRes(null)
                    setResModalOpen(true)
                  }
                }}
              >
                <Plus className="w-4 h-4" />
                {activeTab === "skus" ? "Tambah SKU" : "Buat Reservasi"}
              </Button>
            ) : null}
          </div>
        }
      />

      {inv.error ? (
        <AdminFeedbackBanner type="error" message={inv.error} onClose={() => inv.setError(null)} />
      ) : null}

      <AdminKpiStrip items={kpiItems} loading={inv.loading && inv.items.length === 0} columns={4} />

      <div className="flex items-center justify-between">
        <AdminSegmentedControl<InventoryTab>
          label="Tampilan modul stok gudang"
          value={activeTab}
          options={tabOptions}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === "skus" ? (
        <InventoryListPanel
          items={inv.paginatedItems}
          stockLocations={inv.stockLocations}
          total={inv.skuTotal}
          offset={inv.skuOffset}
          limit={inv.skuLimit}
          loading={inv.loading}
          segment={inv.skuSegment}
          searchQuery={inv.skuSearch}
          canAdjustInventory={canAdjustInventory}
          onSearchChange={inv.setSkuSearch}
          onSegmentChange={inv.setSkuSegment}
          onOffsetChange={inv.setSkuOffset}
          onAdjustStock={setAdjustTarget}
          onDeleteItem={setDeleteSkuTarget}
        />
      ) : (
        <ReservationListPanel
          reservations={inv.paginatedReservations}
          total={inv.reservationTotal}
          offset={inv.reservationOffset}
          limit={inv.reservationLimit}
          loading={inv.loading}
          locations={inv.stockLocations}
          inventoryItems={inv.items}
          locationFilter={inv.reservationLocationId}
          searchQuery={inv.reservationSearch}
          canAdjustInventory={canAdjustInventory}
          onLocationFilterChange={inv.setReservationLocationId}
          onSearchChange={inv.setReservationSearch}
          onOffsetChange={inv.setReservationOffset}
          onEditReservation={(res) => { setEditingRes(res); setResModalOpen(true) }}
          onDeleteReservation={setDeleteResTarget}
          onCreateReservation={() => { setEditingRes(null); setResModalOpen(true) }}
        />
      )}

      <CreateInventoryItemModal
        open={createSkuOpen}
        stockLocations={inv.stockLocations}
        onClose={() => setCreateSkuOpen(false)}
        onSuccess={() => void inv.reload()}
      />
      <QuickAdjustStockModal
        open={Boolean(adjustTarget)}
        item={adjustTarget}
        stockLocations={inv.stockLocations}
        onClose={() => setAdjustTarget(null)}
        onSuccess={() => void inv.reload()}
      />
      <DeleteInventoryItemModal
        open={Boolean(deleteSkuTarget)}
        item={deleteSkuTarget}
        onClose={() => setDeleteSkuTarget(null)}
        onSuccess={() => void inv.reload()}
      />
      <CreateEditReservationModal
        open={resModalOpen}
        reservation={editingRes}
        locations={inv.stockLocations}
        inventoryItems={inv.items}
        loading={submittingRes}
        onClose={() => { setResModalOpen(false); setEditingRes(null) }}
        onCreate={handleCreateReservation}
        onUpdate={handleUpdateReservation}
      />
      <DeleteReservationModal
        open={Boolean(deleteResTarget)}
        reservation={deleteResTarget}
        locations={inv.stockLocations}
        loading={submittingRes}
        onClose={() => setDeleteResTarget(null)}
        onConfirm={handleDeleteReservation}
      />
    </div>
  )
}

export default function InterdispoInventoryPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.inventory">
      <InterdispoInventoryContent />
    </RoutePermissionGuard>
  )
}
