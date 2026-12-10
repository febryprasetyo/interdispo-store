import { Button, Input, Label, Textarea } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { AdminModal, ConfirmDeleteModal } from "../ui"
import {
  createInventoryItemApi,
  createLocationLevelApi,
  deleteInventoryItemApi,
  updateLocationLevelApi,
} from "./inventory-api"
import {
  formatInventoryNumber,
  getInventoryDisplaySku,
  getInventoryDisplayTitle,
  type InventoryItemRecord,
  resolveLocationName,
  type StockLocationOption,
} from "./types"

export interface CreateInventoryItemModalProps {
  open: boolean
  stockLocations: StockLocationOption[]
  onClose: () => void
  onSuccess: (message: string) => void
}

export function CreateInventoryItemModal({
  open,
  stockLocations,
  onClose,
  onSuccess,
}: CreateInventoryItemModalProps) {
  const [sku, setSku] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [locationId, setLocationId] = useState("")
  const [initialStock, setInitialStock] = useState("0")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setSku("")
    setTitle("")
    setDescription("")
    setLocationId(stockLocations[0]?.id ?? "")
    setInitialStock("0")
    setError(null)
  }, [open, stockLocations])

  const handleSubmit = async () => {
    const cleanSku = sku.trim()
    const cleanTitle = title.trim()
    if (!cleanSku) {
      setError("Kode SKU wajib diisi.")
      return
    }
    if (!cleanTitle) {
      setError("Nama produk / judul SKU wajib diisi.")
      return
    }
    const parsedStock = Number(initialStock)
    if (
      locationId &&
      (!Number.isFinite(parsedStock) || parsedStock < 0 || !Number.isInteger(parsedStock))
    ) {
      setError("Stok awal harus berupa bilangan bulat 0 atau lebih.")
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const created = await createInventoryItemApi({
        sku: cleanSku,
        title: cleanTitle,
        description: description.trim() || undefined,
      })
      if (locationId) {
        await createLocationLevelApi(created.id, {
          location_id: locationId,
          stocked_quantity: parsedStock,
        })
      }
      onSuccess(`SKU ${cleanSku} berhasil ditambahkan ke stok gudang.`)
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menambahkan SKU baru."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={submitting}
      title="Tambah SKU Inventaris"
      subtitle="Buat item inventaris baru beserta alokasi stok awal di lokasi gudang."
      size="md"
      footer={
        <>
          <Button
            variant="secondary"
            size="small"
            disabled={submitting}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            size="small"
            disabled={submitting}
            onClick={() => void handleSubmit()}
          >
            {submitting ? "Menyimpan..." : "Simpan SKU"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error ? (
          <div className="rounded-md border border-[var(--id-danger)]/30 bg-[var(--id-danger)]/10 px-3 py-2 text-xs text-[var(--id-danger)]">
            {error}
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inv-create-sku" size="small" weight="plus">
            Kode SKU *
          </Label>
          <Input
            id="inv-create-sku"
            size="small"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="Contoh: ALKES-SYR-3ML"
            disabled={submitting}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inv-create-title" size="small" weight="plus">
            Nama Produk / Judul SKU *
          </Label>
          <Input
            id="inv-create-title"
            size="small"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Spuit Steril 3 ml (Box isi 100)"
            disabled={submitting}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inv-create-desc" size="small" weight="plus">
            Keterangan (Opsional)
          </Label>
          <Textarea
            id="inv-create-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Catatan penyimpanan, ukuran kemasan, atau informasi rak..."
            disabled={submitting}
          />
        </div>

        {stockLocations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="inv-create-location" size="small" weight="plus">
                Lokasi Gudang Awal
              </Label>
              <select
                id="inv-create-location"
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                disabled={submitting}
                className="h-8 w-full rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 text-xs text-ui-fg-base focus:outline-none focus:ring-2 focus:ring-[var(--id-primary)]/30"
              >
                <option value="">Tanpa alokasi lokasi awal</option>
                {stockLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="inv-create-qty" size="small" weight="plus">
                Stok Awal (Unit)
              </Label>
              <Input
                id="inv-create-qty"
                type="number"
                min={0}
                step={1}
                size="small"
                value={initialStock}
                onChange={(e) => setInitialStock(e.target.value)}
                disabled={submitting || !locationId}
              />
            </div>
          </div>
        ) : null}
      </div>
    </AdminModal>
  )
}

export interface QuickAdjustStockModalProps {
  open: boolean
  item: InventoryItemRecord | null
  stockLocations: StockLocationOption[]
  onClose: () => void
  onSuccess: (message: string) => void
}

export function QuickAdjustStockModal({
  open,
  item,
  stockLocations,
  onClose,
  onSuccess,
}: QuickAdjustStockModalProps) {
  const [locationId, setLocationId] = useState("")
  const [stockedQty, setStockedQty] = useState("0")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const levels = useMemo(
    () => (Array.isArray(item?.location_levels) ? item.location_levels : []),
    [item]
  )

  const selectedLevel = useMemo(
    () => levels.find((lvl) => lvl.location_id === locationId) ?? null,
    [levels, locationId]
  )

  useEffect(() => {
    if (!open || !item) return
    const firstLevel = Array.isArray(item.location_levels)
      ? item.location_levels[0]
      : undefined
    const defaultLocId = firstLevel?.location_id ?? stockLocations[0]?.id ?? ""
    setLocationId(defaultLocId)
    setStockedQty(String(firstLevel?.stocked_quantity ?? 0))
    setError(null)
  }, [open, item, stockLocations])

  const handleLocationChange = (nextLocId: string) => {
    setLocationId(nextLocId)
    const found = levels.find((lvl) => lvl.location_id === nextLocId)
    setStockedQty(String(found?.stocked_quantity ?? 0))
    setError(null)
  }

  const handleSubmit = async () => {
    if (!item) return
    if (!locationId) {
      setError("Pilih lokasi gudang terlebih dahulu.")
      return
    }
    const parsed = Number(stockedQty)
    if (!Number.isFinite(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
      setError("Jumlah stok harus berupa bilangan bulat 0 atau lebih.")
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      if (selectedLevel) {
        await updateLocationLevelApi(item.id, locationId, {
          stocked_quantity: parsed,
        })
      } else {
        await createLocationLevelApi(item.id, {
          location_id: locationId,
          stocked_quantity: parsed,
        })
      }
      const locName = resolveLocationName(locationId, stockLocations)
      onSuccess(
        `Stok ${getInventoryDisplaySku(item)} di ${locName} diperbarui menjadi ${formatInventoryNumber(parsed)} unit.`
      )
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyesuaikan jumlah stok."
      )
    } finally {
      setSubmitting(false)
    }
  }

  const skuLabel = item ? getInventoryDisplaySku(item) : ""
  const titleLabel = item ? getInventoryDisplayTitle(item) : ""

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={submitting}
      title="Sesuaikan Stok Cepat"
      subtitle={item ? `${skuLabel} — ${titleLabel}` : undefined}
      size="md"
      footer={
        <>
          <Button
            variant="secondary"
            size="small"
            disabled={submitting}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            size="small"
            disabled={submitting || !locationId}
            onClick={() => void handleSubmit()}
          >
            {submitting ? "Menyimpan..." : "Simpan Penyesuaian"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error ? (
          <div className="rounded-md border border-[var(--id-danger)]/30 bg-[var(--id-danger)]/10 px-3 py-2 text-xs text-[var(--id-danger)]">
            {error}
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inv-adjust-location" size="small" weight="plus">
            Lokasi Gudang
          </Label>
          <select
            id="inv-adjust-location"
            value={locationId}
            onChange={(e) => handleLocationChange(e.target.value)}
            disabled={submitting || stockLocations.length === 0}
            className="h-8 w-full rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 text-xs text-ui-fg-base focus:outline-none focus:ring-2 focus:ring-[var(--id-primary)]/30"
          >
            {stockLocations.length === 0 ? (
              <option value="">Belum ada lokasi gudang</option>
            ) : (
              stockLocations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))
            )}
          </select>
        </div>

        {selectedLevel ? (
          <div className="grid grid-cols-3 gap-2 rounded-md border border-ui-border-base bg-ui-bg-subtle p-3 text-center">
            <div className="flex flex-col">
              <span className="text-[11px] text-ui-fg-subtle">Stok Saat Ini</span>
              <span className="font-mono text-sm font-semibold text-ui-fg-base">
                {formatInventoryNumber(selectedLevel.stocked_quantity)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] text-ui-fg-subtle">Direservasi</span>
              <span className="font-mono text-sm font-semibold text-ui-fg-base">
                {formatInventoryNumber(selectedLevel.reserved_quantity)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] text-ui-fg-subtle">Tersedia</span>
              <span className="font-mono text-sm font-semibold text-[var(--id-primary)]">
                {formatInventoryNumber(
                  selectedLevel.available_quantity ??
                    Math.max(
                      0,
                      selectedLevel.stocked_quantity -
                        selectedLevel.reserved_quantity
                    )
                )}
              </span>
            </div>
          </div>
        ) : locationId ? (
          <p className="text-xs text-ui-fg-subtle">
            Lokasi ini belum memiliki catatan stok untuk SKU tersebut. Menyimpan
            akan membuat level stok baru di lokasi ini.
          </p>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inv-adjust-qty" size="small" weight="plus">
            Total Stok Baru (Unit)
          </Label>
          <Input
            id="inv-adjust-qty"
            type="number"
            min={0}
            step={1}
            size="small"
            value={stockedQty}
            onChange={(e) => setStockedQty(e.target.value)}
            disabled={submitting || !locationId}
          />
        </div>
      </div>
    </AdminModal>
  )
}

export interface DeleteInventoryItemModalProps {
  open: boolean
  item: InventoryItemRecord | null
  onClose: () => void
  onSuccess: (message: string) => void
}

export function DeleteInventoryItemModal({
  open,
  item,
  onClose,
  onSuccess,
}: DeleteInventoryItemModalProps) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) setError(null)
  }, [open, item])

  const handleConfirm = async () => {
    if (!item) return
    setDeleting(true)
    setError(null)
    try {
      await deleteInventoryItemApi(item.id)
      onSuccess(`SKU ${getInventoryDisplaySku(item)} berhasil dihapus.`)
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus SKU inventaris."
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <ConfirmDeleteModal
      open={open}
      onClose={onClose}
      onConfirm={handleConfirm}
      loading={deleting}
      title="Hapus SKU Inventaris?"
      confirmLabel="Ya, Hapus SKU"
      description={
        <div className="flex flex-col gap-2">
          <p>
            SKU{" "}
            <span className="font-mono font-semibold text-ui-fg-base">
              {item ? getInventoryDisplaySku(item) : ""}
            </span>{" "}
            ({item ? getInventoryDisplayTitle(item) : ""}) beserta seluruh level
            stok lokasinya akan dihapus permanen.
          </p>
          {error ? (
            <p className="rounded-md border border-[var(--id-danger)]/30 bg-[var(--id-danger)]/10 px-2.5 py-1.5 text-xs text-[var(--id-danger)]">
              {error}
            </p>
          ) : null}
        </div>
      }
    />
  )
}
