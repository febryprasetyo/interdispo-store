import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { AdminModal, ConfirmDeleteModal, ToggleSwitch } from "../ui"
import {
  type CreateCategoryInput,
  type CreateCollectionInput,
  type ProductCategoryRecord,
  type ProductCollectionRecord,
  slugifyHandle,
  type UpdateCategoryInput,
  type UpdateCollectionInput,
} from "./types"

const FIELD_STYLE = {
  backgroundColor: "var(--id-surface)",
  border: "1px solid var(--id-border)",
  color: "var(--id-text)",
}

export interface CategoryFormModalProps {
  open: boolean
  category: ProductCategoryRecord | null
  allCategories: ProductCategoryRecord[]
  saving: boolean
  onClose: () => void
  onSubmit: (payload: CreateCategoryInput | UpdateCategoryInput) => Promise<void>
}

export function CategoryFormModal({
  open,
  category,
  allCategories,
  saving,
  onClose,
  onSubmit,
}: CategoryFormModalProps) {
  const isEdit = Boolean(category)
  const [name, setName] = useState("")
  const [handle, setHandle] = useState("")
  const [handleTouched, setHandleTouched] = useState(false)
  const [description, setDescription] = useState("")
  const [parentId, setParentId] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [isInternal, setIsInternal] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(category?.name ?? "")
    setHandle(category?.handle ?? "")
    setHandleTouched(Boolean(category))
    setDescription(category?.description ?? "")
    setParentId(category?.parent_category_id ?? "")
    setIsActive(category ? category.is_active !== false : true)
    setIsInternal(Boolean(category?.is_internal))
    setValidationError(null)
  }, [open, category])

  const parentOptions = allCategories.filter((c) => c.id !== category?.id)

  const handleNameChange = (value: string) => {
    setName(value)
    if (!handleTouched && !isEdit) {
      setHandle(slugifyHandle(value))
    }
  }

  const handleSave = async () => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      setValidationError("Nama kategori wajib diisi.")
      return
    }
    setValidationError(null)
    const normalizedHandle = slugifyHandle(handle.trim() || trimmedName)
    await onSubmit({
      name: trimmedName,
      handle: normalizedHandle || undefined,
      description: description.trim(),
      is_active: isActive,
      is_internal: isInternal,
      parent_category_id: parentId || null,
    })
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      title={isEdit ? "Edit Kategori Produk" : "Tambah Kategori Produk"}
      subtitle={
        isEdit
          ? "Perbarui informasi dasar, hierarki, dan visibilitas kategori."
          : "Buat kategori baru untuk mengelompokkan katalog alat kesehatan."
      }
      footer={
        <>
          <Button variant="secondary" size="small" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="small"
            isLoading={saving}
            onClick={() => void handleSave()}
          >
            {isEdit ? "Simpan Perubahan" : "Buat Kategori"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {validationError ? (
          <p className="text-xs font-medium text-ui-fg-error">{validationError}</p>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Nama Kategori *</span>
          <input
            type="text"
            value={name}
            disabled={saving}
            placeholder="Contoh: Alat Diagnosis"
            onChange={(e) => handleNameChange(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm"
            style={FIELD_STYLE}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Handle (Slug URL)</span>
          <input
            type="text"
            value={handle}
            disabled={saving}
            placeholder="alat-diagnosis"
            onChange={(e) => {
              setHandleTouched(true)
              setHandle(e.target.value)
            }}
            className="w-full rounded-lg px-3 py-2 text-sm font-mono"
            style={FIELD_STYLE}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Kategori Induk</span>
          <select
            value={parentId}
            disabled={saving}
            onChange={(e) => setParentId(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm"
            style={FIELD_STYLE}
          >
            <option value="">Tidak ada (Kategori Utama)</option>
            {parentOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Deskripsi</span>
          <textarea
            rows={3}
            value={description}
            disabled={saving}
            placeholder="Deskripsi singkat kategori untuk panduan katalog..."
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm"
            style={FIELD_STYLE}
          />
        </label>

        <ToggleSwitch
          checked={isActive}
          disabled={saving}
          onChange={setIsActive}
          label="Status Aktif"
          description="Kategori aktif dapat dipilih dan ditampilkan pada katalog."
        />

        <ToggleSwitch
          checked={isInternal}
          disabled={saving}
          onChange={setIsInternal}
          label="Kategori Internal"
          description="Sembunyikan dari etalase publik storefront (khusus operasional internal)."
        />
      </div>
    </AdminModal>
  )
}

export interface CollectionFormModalProps {
  open: boolean
  collection: ProductCollectionRecord | null
  saving: boolean
  onClose: () => void
  onSubmit: (payload: CreateCollectionInput | UpdateCollectionInput) => Promise<void>
}

export function CollectionFormModal({
  open,
  collection,
  saving,
  onClose,
  onSubmit,
}: CollectionFormModalProps) {
  const isEdit = Boolean(collection)
  const [title, setTitle] = useState("")
  const [handle, setHandle] = useState("")
  const [handleTouched, setHandleTouched] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setTitle(collection?.title ?? "")
    setHandle(collection?.handle ?? "")
    setHandleTouched(Boolean(collection))
    setValidationError(null)
  }, [open, collection])

  const handleTitleChange = (value: string) => {
    setTitle(value)
    if (!handleTouched && !isEdit) {
      setHandle(slugifyHandle(value))
    }
  }

  const handleSave = async () => {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setValidationError("Nama koleksi wajib diisi.")
      return
    }
    setValidationError(null)
    const normalizedHandle = slugifyHandle(handle.trim() || trimmedTitle)
    await onSubmit({
      title: trimmedTitle,
      handle: normalizedHandle || undefined,
    })
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="md"
      title={isEdit ? "Edit Koleksi Produk" : "Tambah Koleksi Produk"}
      subtitle={
        isEdit
          ? "Perbarui judul dan handle koleksi produk."
          : "Buat koleksi baru untuk mengelompokkan produk unggulan atau promo."
      }
      footer={
        <>
          <Button variant="secondary" size="small" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="small"
            isLoading={saving}
            onClick={() => void handleSave()}
          >
            {isEdit ? "Simpan Perubahan" : "Buat Koleksi"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {validationError ? (
          <p className="text-xs font-medium text-ui-fg-error">{validationError}</p>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Nama Koleksi *</span>
          <input
            type="text"
            value={title}
            disabled={saving}
            placeholder="Contoh: Perlengkapan Klinik Pratama"
            onChange={(e) => handleTitleChange(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm"
            style={FIELD_STYLE}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Handle (Slug URL)</span>
          <input
            type="text"
            value={handle}
            disabled={saving}
            placeholder="perlengkapan-klinik-pratama"
            onChange={(e) => {
              setHandleTouched(true)
              setHandle(e.target.value)
            }}
            className="w-full rounded-lg px-3 py-2 text-sm font-mono"
            style={FIELD_STYLE}
          />
        </label>
      </div>
    </AdminModal>
  )
}

export function DeleteCategoryModal({
  open,
  category,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean
  category: ProductCategoryRecord | null
  loading: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  return (
    <ConfirmDeleteModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      title="Hapus Kategori Produk?"
      confirmLabel="Ya, Hapus Kategori"
      description={
        <span>
          Kategori <strong>{category?.name ?? "-"}</strong> akan dihapus permanen. Produk di
          dalamnya tetap tersimpan dan tidak ikut terhapus.
        </span>
      }
    />
  )
}

export function DeleteCollectionModal({
  open,
  collection,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean
  collection: ProductCollectionRecord | null
  loading: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  return (
    <ConfirmDeleteModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      title="Hapus Koleksi Produk?"
      confirmLabel="Ya, Hapus Koleksi"
      description={
        <span>
          Koleksi <strong>{collection?.title ?? "-"}</strong> akan dihapus permanen. Produk di
          dalamnya tetap aman dan tidak ikut terhapus.
        </span>
      }
    />
  )
}
