import { Button, Input, Label } from "@medusajs/ui"
import { type FormEvent, useEffect, useState } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import {
  AdminModal,
  ArrowUpRightOnBox,
  ConfirmDeleteModal,
  PencilSquare,
  Plus,
  Trash,
} from "../ui"
import {
  type AdminProduct,
  type OptionDeleteTarget,
  type OptionFormPayload,
  parseOptionValuesInput,
  type ProductOption,
} from "./types"

export interface ProductOptionModalsProps {
  product: AdminProduct | null
  saving: boolean
  deleting: boolean
  deleteTarget: OptionDeleteTarget | null
  onCloseManage: () => void
  onCreateOption: (productId: string, payload: OptionFormPayload) => Promise<boolean>
  onUpdateOption: (
    productId: string,
    optionId: string,
    payload: OptionFormPayload
  ) => Promise<boolean>
  onRequestDelete: (target: OptionDeleteTarget) => void
  onCloseDelete: () => void
  onConfirmDelete: () => Promise<void>
}

export function ProductOptionModals({
  product,
  saving,
  deleting,
  deleteTarget,
  onCloseManage,
  onCreateOption,
  onUpdateOption,
  onRequestDelete,
  onCloseDelete,
  onConfirmDelete,
}: ProductOptionModalsProps) {
  const [editingOptionId, setEditingOptionId] = useState<string | null>(null)
  const [titleInput, setTitleInput] = useState("")
  const [valuesInput, setValuesInput] = useState("")
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    setEditingOptionId(null)
    setTitleInput("")
    setValuesInput("")
    setValidationError(null)
  }, [product?.id])

  const resetForm = () => {
    setEditingOptionId(null)
    setTitleInput("")
    setValuesInput("")
    setValidationError(null)
  }

  const startEdit = (option: ProductOption) => {
    setEditingOptionId(option.id)
    setTitleInput(option.title)
    const vals = (option.values ?? [])
      .map((v) => v.value?.trim() || "")
      .filter(Boolean)
    setValuesInput(vals.join(", "))
    setValidationError(null)
  }

  const parsedPreview = parseOptionValuesInput(valuesInput)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!product) return

    const trimmedTitle = titleInput.trim()
    const parsedValues = parseOptionValuesInput(valuesInput)

    if (!trimmedTitle) {
      setValidationError("Nama opsi wajib diisi (contoh: Kemasan atau Ukuran).")
      return
    }
    if (parsedValues.length === 0) {
      setValidationError("Masukkan minimal satu nilai opsi, dipisahkan dengan koma.")
      return
    }

    setValidationError(null)
    const ok = editingOptionId
      ? await onUpdateOption(product.id, editingOptionId, {
          title: trimmedTitle,
          values: parsedValues,
        })
      : await onCreateOption(product.id, {
          title: trimmedTitle,
          values: parsedValues,
        })

    if (ok) {
      resetForm()
    }
  }

  const options = product?.options ?? []

  return (
    <>
      <AdminModal
        open={Boolean(product)}
        onClose={onCloseManage}
        closeDisabled={saving || deleting}
        size="xl"
        title={product ? `Kelola Opsi — ${product.title}` : "Kelola Opsi Produk"}
        subtitle="Tambah, ubah, atau hapus atribut opsi kemasan dan ukuran beserta daftar nilainya."
        footer={
          product ? (
            <div className="flex w-full items-center justify-between gap-2">
              <Button
                type="button"
                variant="transparent"
                size="small"
                onClick={() => {
                  onCloseManage()
                  navigateAdmin(`/app/products/${encodeURIComponent(product.id)}`)
                }}
              >
                <span>Buka Tampilan Lanjutan</span>
                <ArrowUpRightOnBox className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="small"
                disabled={saving || deleting}
                onClick={onCloseManage}
              >
                Tutup
              </Button>
            </div>
          ) : null
        }
      >
        {product ? (
          <div className="flex flex-col gap-5">
            {/* Existing options list */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3
                  className="text-xs font-semibold uppercase tracking-wide"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Opsi Terdaftar ({options.length})
                </h3>
                <span className="text-xs" style={{ color: "var(--id-text-muted)" }}>
                  {(product.variants ?? []).length} varian aktif
                </span>
              </div>

              {options.length === 0 ? (
                <div
                  className="rounded-lg p-4 text-xs"
                  style={{
                    backgroundColor: "var(--id-surface-subtle)",
                    border: "1px solid var(--id-border)",
                    color: "var(--id-text-muted)",
                  }}
                >
                  Produk ini belum memiliki opsi khusus. Tambahkan opsi baru melalui formulir di bawah.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {options.map((opt) => {
                    const isEditing = editingOptionId === opt.id
                    const values = (opt.values ?? [])
                      .map((v) => v.value)
                      .filter((v): v is string => Boolean(v))

                    return (
                      <div
                        key={opt.id}
                        className="flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                        style={{
                          backgroundColor: isEditing
                            ? "var(--id-surface-subtle)"
                            : "var(--id-surface)",
                          border: `1px solid ${isEditing ? "var(--id-primary)" : "var(--id-border)"}`,
                        }}
                      >
                        <div className="flex min-w-0 flex-col gap-1.5">
                          <span
                            className="text-sm font-semibold"
                            style={{ color: "var(--id-heading)" }}
                          >
                            {opt.title}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {values.length > 0 ? (
                              values.map((val) => (
                                <span
                                  key={`${opt.id}-${val}`}
                                  className="rounded px-2 py-0.5 text-xs"
                                  style={{
                                    backgroundColor: "var(--id-surface-subtle)",
                                    border: "1px solid var(--id-border)",
                                    color: "var(--id-text)",
                                  }}
                                >
                                  {val}
                                </span>
                              ))
                            ) : (
                              <span
                                className="text-xs"
                                style={{ color: "var(--id-text-muted)" }}
                              >
                                Belum ada nilai
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            type="button"
                            variant="secondary"
                            size="small"
                            disabled={saving || deleting}
                            onClick={() => startEdit(opt)}
                          >
                            <PencilSquare className="h-3.5 w-3.5" />
                            Ubah
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            size="small"
                            disabled={saving || deleting}
                            onClick={() => onRequestDelete({ product, option: opt })}
                          >
                            <Trash className="h-3.5 w-3.5" />
                            Hapus
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Create / Edit Option Form */}
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="flex flex-col gap-3 rounded-lg p-4"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                border: "1px solid var(--id-border)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="text-sm font-semibold"
                  style={{ color: "var(--id-heading)" }}
                >
                  {editingOptionId ? "Ubah Opsi Produk" : "Tambah Opsi Baru"}
                </h3>
                {editingOptionId ? (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="cursor-pointer text-xs font-medium underline"
                    style={{ color: "var(--id-text-muted)" }}
                  >
                    Batal ubah
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="option-title-input" size="small" weight="plus">
                    Nama Opsi
                  </Label>
                  <Input
                    id="option-title-input"
                    size="small"
                    placeholder="Contoh: Kemasan, Ukuran, Volume"
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    disabled={saving}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="option-values-input" size="small" weight="plus">
                    Nilai Opsi (pisahkan dengan koma)
                  </Label>
                  <Input
                    id="option-values-input"
                    size="small"
                    placeholder="Contoh: Box, Karton, Satuan"
                    value={valuesInput}
                    onChange={(e) => setValuesInput(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

              {parsedPreview.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs" style={{ color: "var(--id-text-muted)" }}>
                    Pratinjau nilai:
                  </span>
                  {parsedPreview.map((val) => (
                    <span
                      key={val}
                      className="rounded px-2 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: "var(--id-surface)",
                        border: "1px solid var(--id-border)",
                        color: "var(--id-text)",
                      }}
                    >
                      {val}
                    </span>
                  ))}
                </div>
              ) : null}

              {validationError ? (
                <p className="text-xs font-medium text-ui-fg-error">
                  {validationError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                {editingOptionId ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    disabled={saving}
                    onClick={resetForm}
                  >
                    Batal
                  </Button>
                ) : null}
                <Button type="submit" variant="primary" size="small" isLoading={saving}>
                  <Plus className="h-3.5 w-3.5" />
                  {editingOptionId ? "Simpan Perubahan" : "Tambah Opsi"}
                </Button>
              </div>
            </form>
          </div>
        ) : null}
      </AdminModal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={onCloseDelete}
        onConfirm={onConfirmDelete}
        loading={deleting}
        title="Hapus Opsi Produk?"
        description={
          deleteTarget ? (
            <span>
              Opsi <strong>{deleteTarget.option.title}</strong> akan dihapus dari produk{" "}
              <strong>{deleteTarget.product.title}</strong>. Pastikan varian terkait tidak
              lagi bergantung pada opsi ini.
            </span>
          ) : null
        }
        confirmLabel="Ya, Hapus Opsi"
      />
    </>
  )
}
