import { Button, toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import {
  createLocationLevelApi, createReservationApi, deleteInventoryItemApi, deleteLocationLevelApi,
  deleteReservationApi, getInventoryItemApi, listReservationsApi, listStockLocationsApi,
  updateInventoryItemApi, updateLocationLevelApi, updateReservationApi,
} from "../../../components/inventory/inventory-api"
import { InventoryDetailSections } from "../../../components/inventory/InventoryDetailSections"
import { CreateEditReservationModal, DeleteReservationModal } from "../../../components/inventory/ReservationModals"
import {
  computeInventoryItemTotals, formatInventoryNumber, getInventoryDisplaySku, getInventoryDisplayTitle,
  getInventoryStockStatus, type InventoryItemRecord, type InventoryLocationLevel, type ReservationRecord,
  resolveLocationName, type StockLocationOption, type UpdateInventoryItemInput,
} from "../../../components/inventory/types"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminActionMenu, type AdminActionMenuGroup, AdminFeedbackBanner, type AdminKpiItem, AdminKpiStrip,
  AdminPageHeader, AdminSkeleton, AdminStatusBadge, ArchiveBox, ArrowLeft, ArrowPath,
  ArrowUpRightOnBox, BuildingStorefront, ConfirmDeleteModal, CubeSolid, LockClosedSolid, Trash,
} from "../../../components/ui"
import { useAdminAccess } from "../../../lib/admin-access"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { formatDateTimeId } from "../../../lib/format"
import "../../../styles/interdispo-admin.css"

function InventoryDetailContent({ itemId }: { itemId: string }) {
  const { can } = useAdminAccess()
  const canAdjustInventory = can("action.adjust_inventory")

  const [item, setItem] = useState<InventoryItemRecord | null>(null)
  const [locations, setLocations] = useState<StockLocationOption[]>([])
  const [reservations, setReservations] = useState<ReservationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [deleteSkuOpen, setDeleteSkuOpen] = useState(false)
  const [deleteLevelTarget, setDeleteLevelTarget] = useState<InventoryLocationLevel | null>(null)
  const [resModalOpen, setResModalOpen] = useState(false)
  const [editingRes, setEditingRes] = useState<ReservationRecord | null>(null)
  const [deleteResTarget, setDeleteResTarget] = useState<ReservationRecord | null>(null)

  const loadDetail = useCallback(async () => {
    if (!itemId) return
    setLoading(true)
    setLoadError(null)
    try {
      const [itemRes, locRes, resRes] = await Promise.all([
        getInventoryItemApi(itemId),
        listStockLocationsApi(100),
        listReservationsApi({ inventory_item_id: itemId, limit: 100 }),
      ])
      setItem(itemRes)
      setLocations(locRes.stock_locations)
      setReservations(resRes.reservations)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat detail SKU inventaris.")
    } finally {
      setLoading(false)
    }
  }, [itemId])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  const runMutation = useCallback(
    async (key: string, fn: () => Promise<void>, successMsg: string, fallbackErr: string, reload = true) => {
      setBusyKey(key)
      try {
        await fn()
        toast.success(successMsg)
        if (reload) await loadDetail()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : fallbackErr)
      } finally {
        setBusyKey(null)
      }
    },
    [loadDetail]
  )

  const totals = useMemo(() => (item ? computeInventoryItemTotals(item) : null), [item])
  const statusMeta = useMemo(() => getInventoryStockStatus(totals?.available ?? 0), [totals])

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    if (!totals) return []
    return [
      { label: "Stok Tersedia", value: formatInventoryNumber(totals.available), sub: "Siap dialokasikan & dijual", icon: <CubeSolid className="w-4 h-4" /> },
      { label: "Direservasi", value: formatInventoryNumber(totals.reserved), sub: `${reservations.length} reservasi aktif`, icon: <LockClosedSolid className="w-4 h-4" /> },
      { label: "Total Stok", value: formatInventoryNumber(totals.stocked), sub: "Total fisik tercatat", icon: <ArchiveBox className="w-4 h-4" /> },
      { label: "Lokasi Aktif", value: `${totals.locationCount} gudang`, sub: `Dari ${locations.length} lokasi tersedia`, icon: <BuildingStorefront className="w-4 h-4" /> },
    ]
  }, [totals, reservations.length, locations.length])

  const actionGroups = useMemo<AdminActionMenuGroup[]>(() => {
    if (!item) return []
    return [
      { actions: [{ label: "Buka Tampilan Lanjutan", icon: <ArrowUpRightOnBox className="w-4 h-4" />, onClick: () => navigateAdmin(`/app/inventory/${encodeURIComponent(item.id)}`) }] },
      ...(canAdjustInventory
        ? [{ actions: [{ label: "Hapus SKU", icon: <Trash className="w-4 h-4" />, danger: true, onClick: () => setDeleteSkuOpen(true) }] }]
        : []),
    ]
  }, [item, canAdjustInventory])

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title={item ? getInventoryDisplayTitle(item) : "Detail SKU Inventaris"}
        subtitle={item ? `SKU: ${getInventoryDisplaySku(item)} • Diperbarui ${formatDateTimeId(item.updated_at ?? item.created_at)}` : "Memuat rincian SKU inventaris..."}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="transparent" size="small" onClick={() => navigateAdmin("/app/interdispo-inventory")}>
              <ArrowLeft className="w-4 h-4" />
              Stok Gudang
            </Button>
            <Button variant="secondary" size="small" isLoading={loading} onClick={() => void loadDetail()}>
              <ArrowPath className="w-4 h-4" />
              Muat Ulang
            </Button>
            {item ? <AdminActionMenu ariaLabel="Aksi SKU inventaris" groups={actionGroups} /> : null}
          </div>
        }
      />

      {item ? (
        <div className="flex flex-wrap items-center gap-2 -mt-2">
          <AdminStatusBadge tone={statusMeta.tone} label={statusMeta.label} />
          <span className="font-mono text-xs px-2 py-0.5 rounded border border-ui-border-base bg-ui-bg-subtle text-[var(--id-text-muted)]">
            {getInventoryDisplaySku(item)}
          </span>
        </div>
      ) : null}

      {loadError ? <AdminFeedbackBanner type="error" message={loadError} onClose={() => setLoadError(null)} /> : null}

      {loading && !item ? (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6 flex flex-col gap-3">
          <AdminSkeleton height={24} width="35%" />
          <AdminSkeleton height={16} width="60%" />
          <AdminSkeleton height={16} width="45%" />
        </div>
      ) : item ? (
        <>
          <AdminKpiStrip items={kpiItems} columns={4} />
          <InventoryDetailSections
            item={item}
            locations={locations}
            reservations={reservations}
            canAdjustInventory={canAdjustInventory}
            savingLocationId={busyKey?.startsWith("loc:") ? busyKey.slice(4) : null}
            addingLocation={busyKey === "add-loc"}
            savingMetadata={busyKey === "meta"}
            onAddLocationLevel={(locId, qty) =>
              runMutation("add-loc", async () => { await createLocationLevelApi(item.id, { location_id: locId, stocked_quantity: qty }) }, "Lokasi gudang berhasil ditambahkan.", "Gagal menambahkan lokasi gudang.")
            }
            onUpdateLocationLevel={(locId, qty) =>
              runMutation(`loc:${locId}`, async () => { await updateLocationLevelApi(item.id, locId, { stocked_quantity: qty }) }, "Jumlah stok gudang berhasil diperbarui.", "Gagal memperbarui jumlah stok.")
            }
            onRequestDeleteLocationLevel={setDeleteLevelTarget}
            onCreateReservation={() => { setEditingRes(null); setResModalOpen(true) }}
            onEditReservation={(res) => { setEditingRes(res); setResModalOpen(true) }}
            onDeleteReservation={setDeleteResTarget}
            onSaveMetadata={(payload: UpdateInventoryItemInput) =>
              runMutation("meta", async () => {
                const updated = await updateInventoryItemApi(item.id, payload)
                setItem((prev) => (prev ? { ...prev, ...updated } : updated))
              }, "Informasi & atribut SKU berhasil disimpan.", "Gagal menyimpan informasi SKU.", false)
            }
          />
        </>
      ) : null}

      <CreateEditReservationModal
        open={resModalOpen}
        reservation={editingRes}
        locations={locations}
        inventoryItems={item ? [item] : []}
        lockedInventoryItem={item}
        loading={busyKey === "res"}
        onClose={() => { setResModalOpen(false); setEditingRes(null) }}
        onCreate={(payload) =>
          runMutation("res", async () => { await createReservationApi(payload); setResModalOpen(false) }, "Reservasi stok berhasil dibuat.", "Gagal membuat reservasi stok.")
        }
        onUpdate={(id, payload) =>
          runMutation("res", async () => { await updateReservationApi(id, payload); setResModalOpen(false); setEditingRes(null) }, "Reservasi stok berhasil diperbarui.", "Gagal memperbarui reservasi stok.")
        }
      />
      <DeleteReservationModal
        open={Boolean(deleteResTarget)}
        reservation={deleteResTarget}
        locations={locations}
        loading={busyKey === "res"}
        onClose={() => setDeleteResTarget(null)}
        onConfirm={() => {
          if (!deleteResTarget) return
          void runMutation("res", async () => { await deleteReservationApi(deleteResTarget.id); setDeleteResTarget(null) }, "Reservasi stok berhasil dihapus.", "Gagal menghapus reservasi stok.")
        }}
      />
      <ConfirmDeleteModal
        open={Boolean(deleteLevelTarget)}
        onClose={() => setDeleteLevelTarget(null)}
        loading={busyKey === "del-loc"}
        title="Hapus Lokasi Gudang dari SKU?"
        confirmLabel="Ya, Hapus Lokasi"
        description={<span>Stok SKU ini di lokasi <strong>{resolveLocationName(deleteLevelTarget?.location_id, locations)}</strong> akan dilepas dari daftar pelacakan gudang.</span>}
        onConfirm={() => {
          if (!item || !deleteLevelTarget) return
          void runMutation("del-loc", async () => { await deleteLocationLevelApi(item.id, deleteLevelTarget.location_id); setDeleteLevelTarget(null) }, "Lokasi gudang berhasil dihapus dari SKU.", "Gagal menghapus lokasi gudang.")
        }}
      />
      <ConfirmDeleteModal
        open={deleteSkuOpen}
        onClose={() => setDeleteSkuOpen(false)}
        loading={busyKey === "del-sku"}
        title="Hapus SKU Inventaris?"
        confirmLabel="Ya, Hapus SKU"
        description={<span>SKU <strong className="font-mono">{item ? getInventoryDisplaySku(item) : "-"}</strong> beserta catatan stok gudangnya akan dihapus permanen.</span>}
        onConfirm={() => {
          if (!item) return
          void runMutation("del-sku", async () => { await deleteInventoryItemApi(item.id); navigateAdmin("/app/interdispo-inventory") }, `SKU ${getInventoryDisplaySku(item)} berhasil dihapus.`, "Gagal menghapus SKU inventaris.", false)
        }}
      />
    </div>
  )
}

export default function InterdispoInventoryDetailPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() ?? "" : ""
  return (
    <RoutePermissionGuard requiredPermission="module.inventory">
      <InventoryDetailContent itemId={params.id || fallbackId} />
    </RoutePermissionGuard>
  )
}
