import { Button, Input, Label, Textarea } from "@medusajs/ui"
import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from "react"
import { formatDateTimeId } from "../../lib/format"
import {
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminPanel,
  AdminStatusBadge,
  PencilSquare,
  Plus,
  ToggleSwitch,
  Trash,
} from "../ui"
import {
  formatInventoryNumber,
  getInventoryStockStatus,
  type InventoryItemRecord,
  type InventoryLocationLevel,
  type ReservationRecord,
  resolveLocationName,
  type StockLocationOption,
  type UpdateInventoryItemInput,
} from "./types"

export interface InventoryDetailSectionsProps {
  item: InventoryItemRecord
  locations: StockLocationOption[]
  reservations: ReservationRecord[]
  canAdjustInventory: boolean
  savingLocationId: string | null
  addingLocation: boolean
  savingMetadata: boolean
  onAddLocationLevel: (locationId: string, stockedQuantity: number) => Promise<void>
  onUpdateLocationLevel: (locationId: string, stockedQuantity: number) => Promise<void>
  onRequestDeleteLocationLevel: (level: InventoryLocationLevel) => void
  onCreateReservation: () => void
  onEditReservation: (reservation: ReservationRecord) => void
  onDeleteReservation: (reservation: ReservationRecord) => void
  onSaveMetadata: (payload: UpdateInventoryItemInput) => Promise<void>
}

interface MetadataFormState {
  title: string
  sku: string
  description: string
  weight: string
  length: string
  width: string
  height: string
  hs_code: string
  origin_country: string
  requires_shipping: boolean
}

function toFormState(item: InventoryItemRecord): MetadataFormState {
  const numStr = (val?: number | null) => (val !== null && val !== undefined ? String(val) : "")
  return {
    title: item.title ?? "",
    sku: item.sku ?? "",
    description: item.description ?? "",
    weight: numStr(item.weight),
    length: numStr(item.length),
    width: numStr(item.width),
    height: numStr(item.height),
    hs_code: item.hs_code ?? "",
    origin_country: item.origin_country ?? "",
    requires_shipping: item.requires_shipping !== false,
  }
}

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) && num >= 0 ? num : null
}

function resolveAvailable(lvl: InventoryLocationLevel): number {
  if (lvl.available_quantity !== undefined && lvl.available_quantity !== null) {
    return lvl.available_quantity
  }
  return Math.max(0, Number(lvl.stocked_quantity ?? 0) - Number(lvl.reserved_quantity ?? 0))
}

function FormField({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} size="xsmall" weight="plus">
        {label}
      </Label>
      {children}
    </div>
  )
}

/**
 * 2:1 layout for SKU detail page:
 * Left 2/3 — Stock levels per warehouse location & active reservations for this SKU.
 * Right 1/3 — Editable SKU metadata & physical attributes.
 */
export function InventoryDetailSections({
  item,
  locations,
  reservations,
  canAdjustInventory,
  savingLocationId,
  addingLocation,
  savingMetadata,
  onAddLocationLevel,
  onUpdateLocationLevel,
  onRequestDeleteLocationLevel,
  onCreateReservation,
  onEditReservation,
  onDeleteReservation,
  onSaveMetadata,
}: InventoryDetailSectionsProps) {
  const levels = useMemo(
    () => (Array.isArray(item.location_levels) ? item.location_levels : []),
    [item.location_levels]
  )
  const unassignedLocations = useMemo(() => {
    const assigned = new Set(levels.map((lvl) => lvl.location_id))
    return locations.filter((loc) => !assigned.has(loc.id))
  }, [levels, locations])

  const [showAddLoc, setShowAddLoc] = useState(false)
  const [newLocId, setNewLocId] = useState("")
  const [newLocQty, setNewLocQty] = useState("0")
  const [editingLocId, setEditingLocId] = useState<string | null>(null)
  const [editingQty, setEditingQty] = useState("")
  const [form, setForm] = useState<MetadataFormState>(() => toFormState(item))
  const [isDirty, setIsDirty] = useState(false)

  useEffect(() => {
    setForm(toFormState(item))
    setIsDirty(false)
  }, [item])

  useEffect(() => {
    if (showAddLoc && !newLocId && unassignedLocations.length > 0) {
      setNewLocId(unassignedLocations[0].id)
    }
  }, [showAddLoc, newLocId, unassignedLocations])

  const updateField = <K extends keyof MetadataFormState>(key: K, value: MetadataFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setIsDirty(true)
  }

  const handleAddLocationSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!newLocId) return
    await onAddLocationLevel(newLocId, Math.max(0, Math.floor(Number(newLocQty) || 0)))
    setShowAddLoc(false)
    setNewLocId("")
    setNewLocQty("0")
  }

  const handleSaveInlineQty = async (locationId: string) => {
    await onUpdateLocationLevel(locationId, Math.max(0, Math.floor(Number(editingQty) || 0)))
    setEditingLocId(null)
  }

  const handleMetadataSubmit = async (event: FormEvent) => {
    event.preventDefault()
    await onSaveMetadata({
      title: form.title.trim() || null,
      sku: form.sku.trim() || null,
      description: form.description.trim() || null,
      weight: parseOptionalNumber(form.weight),
      length: parseOptionalNumber(form.length),
      width: parseOptionalNumber(form.width),
      height: parseOptionalNumber(form.height),
      hs_code: form.hs_code.trim() || null,
      origin_country: form.origin_country.trim().toUpperCase() || null,
      requires_shipping: form.requires_shipping,
    })
  }

  const levelColumns: AdminDataColumn<InventoryLocationLevel>[] = [
    { key: "location", header: "Lokasi Gudang", render: (lvl) => <span className="font-medium text-[var(--id-heading)]">{resolveLocationName(lvl.location_id, locations)}</span> },
    { key: "available", header: "Tersedia", align: "right", mono: true, render: (lvl) => <span className="font-semibold text-[var(--id-heading)]">{formatInventoryNumber(resolveAvailable(lvl))}</span> },
    { key: "reserved", header: "Direservasi", align: "right", mono: true, render: (lvl) => <span className="text-[var(--id-text-muted)]">{formatInventoryNumber(lvl.reserved_quantity)}</span> },
    {
      key: "stocked",
      header: "Total Stok",
      align: "right",
      mono: true,
      render: (lvl) => {
        if (editingLocId === lvl.location_id) {
          const busy = savingLocationId === lvl.location_id
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Input type="number" min={0} step={1} size="small" className="w-24 text-right font-mono" value={editingQty} disabled={busy} onChange={(e) => setEditingQty(e.target.value)} />
              <Button variant="primary" size="small" isLoading={busy} onClick={() => void handleSaveInlineQty(lvl.location_id)}>Simpan</Button>
              <Button variant="secondary" size="small" disabled={busy} onClick={() => setEditingLocId(null)}>Batal</Button>
            </div>
          )
        }
        return <span className="font-medium text-[var(--id-text)]">{formatInventoryNumber(lvl.stocked_quantity)}</span>
      },
    },
    {
      key: "status",
      header: "Status",
      render: (lvl) => {
        const meta = getInventoryStockStatus(resolveAvailable(lvl))
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (lvl) => {
        if (!canAdjustInventory || editingLocId === lvl.location_id) return <span className="text-xs text-[var(--id-text-muted)]">—</span>
        const hasRes = Number(lvl.reserved_quantity ?? 0) > 0
        return (
          <div className="flex items-center justify-end gap-1.5">
            <Button variant="secondary" size="small" onClick={() => { setEditingLocId(lvl.location_id); setEditingQty(String(Number(lvl.stocked_quantity ?? 0))) }}>
              <PencilSquare className="w-3.5 h-3.5" />
              Edit Stok
            </Button>
            <Button variant="transparent" size="small" disabled={hasRes} title={hasRes ? "Tidak dapat menghapus lokasi yang masih memiliki reservasi aktif" : "Hapus lokasi dari SKU ini"} onClick={() => onRequestDeleteLocationLevel(lvl)}>
              <Trash className="w-3.5 h-3.5 text-ui-fg-error" />
            </Button>
          </div>
        )
      },
    },
  ]

  const reservationColumns: AdminDataColumn<ReservationRecord>[] = [
    { key: "location", header: "Lokasi Gudang", render: (res) => <span className="font-medium text-[var(--id-heading)]">{resolveLocationName(res.location_id, locations)}</span> },
    { key: "quantity", header: "Jumlah", align: "right", mono: true, render: (res) => <span className="font-semibold text-[var(--id-heading)]">{formatInventoryNumber(res.quantity)} unit</span> },
    {
      key: "source",
      header: "Sumber / Keterangan",
      render: (res) => {
        const isOrder = Boolean(res.line_item_id)
        const note = res.description?.trim() || (res.line_item_id ? `Line Item: ${res.line_item_id}` : "Reservasi manual")
        return (
          <div className="flex flex-col items-start gap-1 py-0.5 max-w-[220px]">
            <AdminStatusBadge tone={isOrder ? "info" : "neutral"} label={isOrder ? "Pesanan" : "Manual"} />
            <span className="text-xs text-[var(--id-text-muted)] truncate max-w-full" title={note}>{note}</span>
          </div>
        )
      },
    },
    { key: "created_at", header: "Dibuat", render: (res) => <span className="text-xs text-[var(--id-text-muted)] whitespace-nowrap">{formatDateTimeId(res.created_at)}</span> },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (res) =>
        canAdjustInventory ? (
          <div className="flex items-center justify-end gap-1.5">
            <Button variant="secondary" size="small" onClick={() => onEditReservation(res)}>Edit</Button>
            <Button variant="transparent" size="small" onClick={() => onDeleteReservation(res)}><Trash className="w-3.5 h-3.5 text-ui-fg-error" /></Button>
          </div>
        ) : <span className="text-xs text-[var(--id-text-muted)]">—</span>,
    },
  ]

  const inputDisabled = !canAdjustInventory || savingMetadata

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
      <div className="xl:col-span-2 flex flex-col gap-5">
        <AdminPanel
          title="Level Stok per Lokasi Gudang"
          description="Kelola ketersediaan stok SKU ini di setiap gudang penyimpanan."
          padding="flush"
          actions={
            canAdjustInventory && unassignedLocations.length > 0 ? (
              <Button variant="secondary" size="small" onClick={() => setShowAddLoc((prev) => !prev)}>
                <Plus className="w-4 h-4" />
                {showAddLoc ? "Tutup Form" : "Tambah Lokasi"}
              </Button>
            ) : undefined
          }
        >
          {showAddLoc && unassignedLocations.length > 0 ? (
            <form
              onSubmit={(e) => void handleAddLocationSubmit(e)}
              className="flex flex-wrap items-end gap-3 border-b px-5 py-3.5"
              style={{ borderColor: "var(--id-border)", backgroundColor: "var(--id-surface-subtle)" }}
            >
              <div className="min-w-[200px] flex-1">
                <FormField id="add-loc-select" label="Pilih Lokasi Gudang">
                  <select
                    id="add-loc-select"
                    value={newLocId}
                    onChange={(e) => setNewLocId(e.target.value)}
                    className="h-8 rounded-md border px-2.5 text-xs outline-none"
                    style={{ backgroundColor: "var(--id-surface)", borderColor: "var(--id-border)", color: "var(--id-text)" }}
                  >
                    {unassignedLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
              <div className="w-32">
                <FormField id="add-loc-qty" label="Stok Awal">
                  <Input id="add-loc-qty" type="number" min={0} step={1} size="small" value={newLocQty} onChange={(e) => setNewLocQty(e.target.value)} />
                </FormField>
              </div>
              <div className="flex items-center gap-2">
                <Button type="submit" variant="primary" size="small" isLoading={addingLocation}>
                  Tambahkan
                </Button>
                <Button type="button" variant="secondary" size="small" disabled={addingLocation} onClick={() => setShowAddLoc(false)}>
                  Batal
                </Button>
              </div>
            </form>
          ) : null}

          <AdminDataTable
            columns={levelColumns}
            rows={levels}
            getRowId={(lvl) => lvl.id || lvl.location_id}
            empty={
              <AdminEmptyState
                title="Belum ada lokasi gudang terdaftar"
                description="Tambahkan lokasi gudang untuk mulai melacak stok SKU ini."
              />
            }
          />
        </AdminPanel>

        <AdminPanel
          title="Reservasi Aktif SKU Ini"
          description="Alokasi unit yang sedang dikunci untuk pesanan atau reservasi manual."
          padding="flush"
          actions={
            canAdjustInventory ? (
              <Button variant="secondary" size="small" onClick={onCreateReservation}>
                <Plus className="w-4 h-4" />
                Buat Reservasi
              </Button>
            ) : undefined
          }
        >
          <AdminDataTable
            columns={reservationColumns}
            rows={reservations}
            getRowId={(res) => res.id}
            empty={
              <AdminEmptyState
                title="Tidak ada reservasi aktif"
                description="Seluruh stok SKU ini sedang bebas dan belum dikunci oleh reservasi apa pun."
              />
            }
          />
        </AdminPanel>
      </div>

      <div className="xl:col-span-1">
        <AdminPanel title="Informasi & Atribut SKU" description="Detail identitas, dimensi fisik, dan pengaturan pengiriman SKU.">
          <form onSubmit={(e) => void handleMetadataSubmit(e)} className="flex flex-col gap-3.5">
            <FormField id="sku-title" label="Nama Produk / Judul SKU">
              <Input id="sku-title" size="small" disabled={inputDisabled} value={form.title} onChange={(e) => updateField("title", e.target.value)} placeholder="Nama produk medis" />
            </FormField>
            <FormField id="sku-code" label="Kode SKU">
              <Input id="sku-code" size="small" className="font-mono" disabled={inputDisabled} value={form.sku} onChange={(e) => updateField("sku", e.target.value)} placeholder="Contoh: INT-SYR-001" />
            </FormField>
            <FormField id="sku-desc" label="Deskripsi">
              <Textarea id="sku-desc" rows={3} disabled={inputDisabled} value={form.description} onChange={(e) => updateField("description", e.target.value)} placeholder="Catatan singkat spesifikasi produk..." />
            </FormField>
            <div className="grid grid-cols-2 gap-2.5">
              <FormField id="sku-weight" label="Berat (gram)">
                <Input id="sku-weight" type="number" min={0} step="any" size="small" disabled={inputDisabled} value={form.weight} onChange={(e) => updateField("weight", e.target.value)} placeholder="0" />
              </FormField>
              <FormField id="sku-origin" label="Negara Asal">
                <Input id="sku-origin" size="small" maxLength={2} disabled={inputDisabled} value={form.origin_country} onChange={(e) => updateField("origin_country", e.target.value)} placeholder="ID" />
              </FormField>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <FormField id="sku-length" label="Panjang (cm)">
                <Input id="sku-length" type="number" min={0} step="any" size="small" disabled={inputDisabled} value={form.length} onChange={(e) => updateField("length", e.target.value)} placeholder="0" />
              </FormField>
              <FormField id="sku-width" label="Lebar (cm)">
                <Input id="sku-width" type="number" min={0} step="any" size="small" disabled={inputDisabled} value={form.width} onChange={(e) => updateField("width", e.target.value)} placeholder="0" />
              </FormField>
              <FormField id="sku-height" label="Tinggi (cm)">
                <Input id="sku-height" type="number" min={0} step="any" size="small" disabled={inputDisabled} value={form.height} onChange={(e) => updateField("height", e.target.value)} placeholder="0" />
              </FormField>
            </div>
            <FormField id="sku-hs" label="Kode HS (HS Code)">
              <Input id="sku-hs" size="small" className="font-mono" disabled={inputDisabled} value={form.hs_code} onChange={(e) => updateField("hs_code", e.target.value)} placeholder="Contoh: 9018.31" />
            </FormField>
            <ToggleSwitch
              label="Memerlukan Pengiriman"
              description="Aktifkan jika produk fisik perlu dikirim melalui kurir."
              checked={form.requires_shipping}
              disabled={inputDisabled}
              onChange={(next) => updateField("requires_shipping", next)}
            />
            {canAdjustInventory ? (
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-ui-border-base">
                {isDirty ? (
                  <Button type="button" variant="secondary" size="small" disabled={savingMetadata} onClick={() => { setForm(toFormState(item)); setIsDirty(false) }}>
                    Batal
                  </Button>
                ) : null}
                <Button type="submit" variant="primary" size="small" disabled={!isDirty} isLoading={savingMetadata}>
                  Simpan Perubahan
                </Button>
              </div>
            ) : null}
          </form>
        </AdminPanel>
      </div>
    </div>
  )
}
