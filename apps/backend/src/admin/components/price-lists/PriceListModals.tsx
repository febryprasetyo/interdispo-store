import { Button, Input, Label, Textarea } from "@medusajs/ui"
import { useEffect, useState } from "react"
import {
  AdminModal,
  AdminSegmentedControl,
  type AdminSegmentedOption,
  ConfirmDeleteModal,
} from "../ui"
import {
  fromDateTimeLocalInput,
  toDateTimeLocalInput,
  type PriceListMutationInput,
  type PriceListRecord,
  type PriceListStatus,
  type PriceListType,
} from "./types"

export {
  AddEditVariantPriceModal,
  type AddEditVariantPriceModalProps,
} from "./VariantPriceModal"

const TYPE_OPTIONS: AdminSegmentedOption<PriceListType>[] = [
  { value: "sale", label: "Harga Diskon" },
  { value: "override", label: "Harga Override" },
]

const STATUS_OPTIONS: AdminSegmentedOption<PriceListStatus>[] = [
  { value: "active", label: "Aktif" },
  { value: "draft", label: "Draft" },
]

export interface CreateEditPriceListModalProps {
  open: boolean
  priceList: PriceListRecord | null
  saving: boolean
  onClose: () => void
  onSubmit: (input: PriceListMutationInput) => Promise<void>
}

export function CreateEditPriceListModal({
  open,
  priceList,
  saving,
  onClose,
  onSubmit,
}: CreateEditPriceListModalProps) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [type, setType] = useState<PriceListType>("sale")
  const [status, setStatus] = useState<PriceListStatus>("active")
  const [startsAt, setStartsAt] = useState("")
  const [endsAt, setEndsAt] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setTitle(priceList?.title ?? "")
    setDescription(priceList?.description ?? "")
    setType(priceList?.type ?? "sale")
    setStatus(priceList?.status ?? "active")
    setStartsAt(toDateTimeLocalInput(priceList?.starts_at))
    setEndsAt(toDateTimeLocalInput(priceList?.ends_at))
    setFormError(null)
  }, [open, priceList])

  const handleSubmit = async () => {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setFormError("Judul daftar harga wajib diisi.")
      return
    }
    const isoStart = fromDateTimeLocalInput(startsAt)
    const isoEnd = fromDateTimeLocalInput(endsAt)
    if (isoStart && isoEnd && new Date(isoEnd) < new Date(isoStart)) {
      setFormError("Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.")
      return
    }
    setFormError(null)
    await onSubmit({
      title: trimmedTitle,
      description: description.trim() || trimmedTitle,
      type,
      status,
      starts_at: isoStart,
      ends_at: isoEnd,
    })
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="lg"
      title={priceList ? "Edit Daftar Harga" : "Buat Daftar Harga Baru"}
      subtitle="Atur skema harga khusus atau diskon berkala untuk varian produk medis."
      footer={
        <>
          <Button variant="secondary" size="small" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="small"
            isLoading={saving}
            onClick={() => void handleSubmit()}
          >
            {priceList ? "Simpan Perubahan" : "Buat Daftar Harga"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pl-title" size="small" weight="plus">
            Judul Daftar Harga <span className="text-[var(--id-danger)]">*</span>
          </Label>
          <Input
            id="pl-title"
            size="small"
            placeholder="Contoh: Harga Kontrak RS Mitra Q4, Diskon Akhir Tahun"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={saving}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pl-description" size="small" weight="plus">
            Deskripsi
          </Label>
          <Textarea
            id="pl-description"
            rows={2}
            placeholder="Penjelasan singkat tujuan daftar harga atau segmen penerima..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={saving}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label size="small" weight="plus">
              Tipe Harga
            </Label>
            <AdminSegmentedControl<PriceListType>
              label="Tipe daftar harga"
              value={type}
              onChange={setType}
              options={TYPE_OPTIONS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label size="small" weight="plus">
              Status
            </Label>
            <AdminSegmentedControl<PriceListStatus>
              label="Status daftar harga"
              value={status}
              onChange={setStatus}
              options={STATUS_OPTIONS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pl-starts-at" size="small" weight="plus">
              Mulai Berlaku (Opsional)
            </Label>
            <Input
              id="pl-starts-at"
              type="datetime-local"
              size="small"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pl-ends-at" size="small" weight="plus">
              Berakhir Pada (Opsional)
            </Label>
            <Input
              id="pl-ends-at"
              type="datetime-local"
              size="small"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              disabled={saving}
            />
          </div>
        </div>

        {formError ? (
          <p className="text-xs text-[var(--id-danger)]">{formError}</p>
        ) : null}
      </div>
    </AdminModal>
  )
}

export interface DeletePriceListModalProps {
  open: boolean
  priceList: PriceListRecord | null
  saving: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}

export function DeletePriceListModal({
  open,
  priceList,
  saving,
  onClose,
  onConfirm,
}: DeletePriceListModalProps) {
  return (
    <ConfirmDeleteModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={saving}
      title="Hapus Daftar Harga?"
      confirmLabel="Ya, Hapus Daftar Harga"
      description={
        <span>
          Daftar harga{" "}
          <strong className="text-ui-fg-base">{priceList?.title ?? ""}</strong> beserta
          seluruh harga varian khususnya akan dihapus permanen. Harga standar katalog
          produk tidak terpengaruh.
        </span>
      }
    />
  )
}
