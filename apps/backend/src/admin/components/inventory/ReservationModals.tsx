import { Button, Input, Label, Textarea } from "@medusajs/ui"
import { type FormEvent, useEffect, useState } from "react"
import { AdminModal, ConfirmDeleteModal } from "../ui"
import {
  type CreateReservationInput,
  formatInventoryNumber,
  getInventoryDisplaySku,
  getInventoryDisplayTitle,
  type InventoryItemRecord,
  type ReservationRecord,
  resolveLocationName,
  type StockLocationOption,
  type UpdateReservationInput,
} from "./types"

export interface CreateEditReservationModalProps {
  open: boolean
  reservation: ReservationRecord | null
  locations: StockLocationOption[]
  inventoryItems: InventoryItemRecord[]
  lockedInventoryItem?: InventoryItemRecord | null
  loading?: boolean
  onClose: () => void
  onCreate: (payload: CreateReservationInput) => Promise<void>
  onUpdate: (id: string, payload: UpdateReservationInput) => Promise<void>
}

/**
 * Modal for creating a new stock reservation or editing an existing one.
 */
export function CreateEditReservationModal({
  open,
  reservation,
  locations,
  inventoryItems,
  lockedInventoryItem = null,
  loading = false,
  onClose,
  onCreate,
  onUpdate,
}: CreateEditReservationModalProps) {
  const isEdit = Boolean(reservation)
  const [inventoryItemId, setInventoryItemId] = useState("")
  const [locationId, setLocationId] = useState("")
  const [quantity, setQuantity] = useState("1")
  const [description, setDescription] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setFormError(null)
    if (reservation) {
      setInventoryItemId(reservation.inventory_item_id)
      setLocationId(reservation.location_id)
      setQuantity(String(Math.max(1, Number(reservation.quantity || 1))))
      setDescription(reservation.description ?? "")
      return
    }
    setInventoryItemId(
      lockedInventoryItem?.id ?? inventoryItems[0]?.id ?? ""
    )
    const defaultLoc =
      lockedInventoryItem?.location_levels?.[0]?.location_id ??
      locations[0]?.id ??
      ""
    setLocationId(defaultLoc)
    setQuantity("1")
    setDescription("")
  }, [open, reservation, lockedInventoryItem, inventoryItems, locations])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const parsedQty = Math.floor(Number(quantity))
    if (!Number.isFinite(parsedQty) || parsedQty < 1) {
      setFormError("Jumlah reservasi harus berupa angka minimal 1 unit.")
      return
    }
    if (!locationId) {
      setFormError("Pilih lokasi gudang terlebih dahulu.")
      return
    }

    if (isEdit && reservation) {
      await onUpdate(reservation.id, {
        location_id: locationId,
        quantity: parsedQty,
        description: description.trim() || null,
      })
      return
    }

    if (!inventoryItemId) {
      setFormError("Pilih SKU inventaris terlebih dahulu.")
      return
    }

    await onCreate({
      inventory_item_id: inventoryItemId,
      location_id: locationId,
      quantity: parsedQty,
      description: description.trim() || undefined,
    })
  }

  const selectStyle = {
    backgroundColor: "var(--id-surface)",
    borderColor: "var(--id-border)",
    color: "var(--id-text)",
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={loading}
      size="md"
      title={isEdit ? "Edit Reservasi Stok" : "Buat Reservasi Stok"}
      subtitle={
        isEdit
          ? "Perbarui jumlah unit, lokasi gudang, atau catatan reservasi."
          : "Kunci sejumlah stok di lokasi gudang tertentu agar tidak terpakai transaksi lain."
      }
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            size="small"
            disabled={loading}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form="interdispo-reservation-form"
            variant="primary"
            size="small"
            isLoading={loading}
          >
            {isEdit ? "Simpan Perubahan" : "Buat Reservasi"}
          </Button>
        </>
      }
    >
      <form
        id="interdispo-reservation-form"
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-4"
      >
        {formError ? (
          <div
            className="rounded-md border px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: "var(--id-danger-bg)",
              borderColor: "var(--id-danger-border)",
              color: "var(--id-danger-text)",
            }}
          >
            {formError}
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="res-sku-select" size="small" weight="plus">
            SKU Inventaris
          </Label>
          {lockedInventoryItem ? (
            <div
              className="rounded-md border px-3 py-2 text-xs"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderColor: "var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              <span className="font-mono font-semibold text-[var(--id-heading)]">
                {getInventoryDisplaySku(lockedInventoryItem)}
              </span>{" "}
              — {getInventoryDisplayTitle(lockedInventoryItem)}
            </div>
          ) : (
            <select
              id="res-sku-select"
              value={inventoryItemId}
              disabled={isEdit || loading}
              onChange={(event) => setInventoryItemId(event.target.value)}
              className="h-9 w-full rounded-md border px-3 text-xs outline-none disabled:opacity-60"
              style={selectStyle}
            >
              <option value="">Pilih SKU Inventaris...</option>
              {inventoryItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {getInventoryDisplaySku(item)} — {getInventoryDisplayTitle(item)}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="res-location-select" size="small" weight="plus">
            Lokasi Gudang
          </Label>
          <select
            id="res-location-select"
            value={locationId}
            disabled={loading}
            onChange={(event) => setLocationId(event.target.value)}
            className="h-9 w-full rounded-md border px-3 text-xs outline-none disabled:opacity-60"
            style={selectStyle}
          >
            <option value="">Pilih Lokasi Gudang...</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="res-qty-input" size="small" weight="plus">
            Jumlah Direservasi (Unit)
          </Label>
          <Input
            id="res-qty-input"
            type="number"
            min={1}
            step={1}
            size="small"
            disabled={loading}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            placeholder="Contoh: 10"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="res-desc-input" size="small" weight="plus">
            Keterangan / Alasan (Opsional)
          </Label>
          <Textarea
            id="res-desc-input"
            rows={3}
            disabled={loading}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Contoh: Alokasi khusus pengiriman rumah sakit mitra"
          />
        </div>
      </form>
    </AdminModal>
  )
}

export interface DeleteReservationModalProps {
  open: boolean
  reservation: ReservationRecord | null
  locations: StockLocationOption[]
  loading?: boolean
  onClose: () => void
  onConfirm: () => Promise<void> | void
}

/**
 * Confirmation modal before releasing/deleting a stock reservation.
 */
export function DeleteReservationModal({
  open,
  reservation,
  locations,
  loading = false,
  onClose,
  onConfirm,
}: DeleteReservationModalProps) {
  const skuLabel = reservation?.inventory_item
    ? getInventoryDisplaySku(reservation.inventory_item)
    : reservation?.inventory_item_id ?? "-"
  const locationLabel = resolveLocationName(reservation?.location_id, locations)
  const qtyLabel = formatInventoryNumber(reservation?.quantity ?? 0)

  return (
    <ConfirmDeleteModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      title="Hapus Reservasi Stok?"
      confirmLabel="Ya, Hapus Reservasi"
      description={
        <span>
          Reservasi sebanyak <strong>{qtyLabel} unit</strong> untuk SKU{" "}
          <strong className="font-mono">{skuLabel}</strong> di gudang{" "}
          <strong>{locationLabel}</strong> akan dihapus dan stok akan kembali
          tersedia.
        </span>
      }
    />
  )
}
