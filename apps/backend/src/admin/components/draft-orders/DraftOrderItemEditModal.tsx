import { Button } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import { formatRupiah } from "../../lib/format"
import { AdminModal, ImageFallbackIcon, TrashIcon } from "../ui"
import { DraftOrderProductPicker } from "./DraftOrderProductPicker"
import {
  addDraftOrderEditItemsApi,
  beginDraftOrderEditApi,
  cancelDraftOrderEditApi,
  confirmDraftOrderEditApi,
  removeDraftOrderEditItemApi,
  updateDraftOrderEditItemApi,
} from "./draft-order-api"
import type {
  DraftOrderPreviewRecord,
  DraftOrderRecord,
  ProductSearchOption,
  ProductVariantOption,
} from "./types"

export interface EditDraftItemsModalProps {
  open: boolean
  draft: DraftOrderRecord
  onClose: () => void
  onSaved: () => void | Promise<void>
}

/**
 * Full item editor modal using the draft-order edit workflow APIs
 * (begin -> add/update/remove items -> confirm or cancel).
 */
export function EditDraftItemsModal({
  open,
  draft,
  onClose,
  onSaved,
}: EditDraftItemsModalProps) {
  const [preview, setPreview] = useState<DraftOrderPreviewRecord | null>(null)
  const [sessionActive, setSessionActive] = useState(false)
  const [initializing, setInitializing] = useState(false)
  const [mutating, setMutating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const startSession = useCallback(async () => {
    setInitializing(true)
    setError(null)
    try {
      const nextPreview = await beginDraftOrderEditApi(draft.id)
      setPreview(nextPreview)
      setSessionActive(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memulai sesi edit item draf.")
    } finally {
      setInitializing(false)
    }
  }, [draft.id])

  useEffect(() => {
    if (!open) {
      setPreview(null)
      setSessionActive(false)
      setError(null)
      return
    }
    void startSession()
  }, [open, startSession])

  const handleAddVariant = async (
    _product: ProductSearchOption,
    variant: ProductVariantOption,
    quantity: number
  ) => {
    setMutating(true)
    setError(null)
    try {
      const nextPreview = await addDraftOrderEditItemsApi(draft.id, [
        { variant_id: variant.id, quantity: Math.max(1, quantity) },
      ])
      if (nextPreview) setPreview(nextPreview)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan item ke draf.")
    } finally {
      setMutating(false)
    }
  }

  const handleUpdateQty = async (itemId: string, nextQty: number) => {
    setMutating(true)
    setError(null)
    try {
      const nextPreview =
        nextQty <= 0
          ? await removeDraftOrderEditItemApi(draft.id, itemId)
          : await updateDraftOrderEditItemApi(draft.id, itemId, { quantity: nextQty })
      if (nextPreview) setPreview(nextPreview)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah jumlah item.")
    } finally {
      setMutating(false)
    }
  }

  const handleCancelSession = async () => {
    if (mutating) return
    if (sessionActive) {
      setMutating(true)
      try {
        await cancelDraftOrderEditApi(draft.id)
      } catch {
        // Ignore cancel errors if session was already closed
      } finally {
        setMutating(false)
      }
    }
    onClose()
  }

  const handleConfirmSession = async () => {
    setMutating(true)
    setError(null)
    try {
      await confirmDraftOrderEditApi(draft.id)
      setSessionActive(false)
      await onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan perubahan item draf.")
    } finally {
      setMutating(false)
    }
  }

  const activeItems = (preview?.items ?? draft.items).filter((item) => item.quantity > 0)
  const subtotal = preview?.subtotal ?? draft.subtotal
  const shippingTotal = preview?.shipping_total ?? draft.shipping_total
  const discountTotal = preview?.discount_total ?? draft.discount_total
  const total = preview?.total ?? draft.total
  const busy = initializing || mutating

  return (
    <AdminModal
      open={open}
      onClose={() => void handleCancelSession()}
      closeDisabled={mutating}
      closeOnBackdrop={false}
      size="2xl"
      title={`Edit Item Draf • ${draft.displayId}`}
      subtitle="Tambah varian produk baru, ubah kuantitas, atau hapus item dari draf pesanan."
      footer={
        <>
          <Button
            variant="secondary"
            size="small"
            disabled={mutating}
            onClick={() => void handleCancelSession()}
          >
            Batalkan Edit
          </Button>
          <Button
            variant="primary"
            size="small"
            disabled={busy || !sessionActive}
            onClick={() => void handleConfirmSession()}
          >
            {mutating ? "Menyimpan..." : "Simpan Perubahan Item"}
          </Button>
        </>
      }
    >
      <div className="max-h-[68vh] overflow-y-auto pr-1 flex flex-col gap-4">
        {error ? (
          <div
            className="rounded-lg border px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: "var(--tag-red-bg)",
              borderColor: "var(--tag-red-border)",
              color: "var(--tag-red-text)",
            }}
          >
            {error}
          </div>
        ) : null}

        {initializing ? (
          <p className="text-xs py-6 text-center" style={{ color: "var(--id-text-muted)" }}>
            Memulai sesi edit item draf...
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                  Item Saat Ini ({activeItems.length})
                </h3>
                <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                  Perubahan langsung diperbarui di pratinjau
                </span>
              </div>

              {activeItems.length === 0 ? (
                <div
                  className="rounded-lg border p-4 text-center text-xs"
                  style={{
                    borderColor: "var(--id-border)",
                    backgroundColor: "var(--id-surface-subtle)",
                    color: "var(--id-text-muted)",
                  }}
                >
                  Belum ada item aktif di draf ini. Cari produk di bawah untuk menambahkan item.
                </div>
              ) : (
                <div
                  className="rounded-lg border divide-y overflow-hidden"
                  style={{ borderColor: "var(--id-border)" }}
                >
                  {activeItems.map((item) => {
                    const thumb = item.thumbnail || item.variant?.product?.thumbnail
                    const sku = item.variant_sku || item.variant?.sku
                    return (
                      <div
                        key={item.id}
                        className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                        style={{ backgroundColor: "var(--id-surface)" }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={item.title}
                              className="w-8 h-8 rounded object-cover border shrink-0"
                              style={{ borderColor: "var(--id-border)" }}
                            />
                          ) : (
                            <div
                              className="w-8 h-8 rounded border flex items-center justify-center shrink-0"
                              style={{
                                borderColor: "var(--id-border)",
                                backgroundColor: "var(--id-surface-subtle)",
                                color: "var(--id-text-muted)",
                              }}
                            >
                              <ImageFallbackIcon className="w-3.5 h-3.5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                              {item.title}
                            </p>
                            <p className="text-[11px] truncate" style={{ color: "var(--id-text-muted)" }}>
                              {item.variant_title || "Standar"}
                              {sku ? ` • ${sku}` : ""} • {formatRupiah(item.unit_price)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div
                            className="inline-flex items-center rounded-md border overflow-hidden"
                            style={{ borderColor: "var(--id-border)" }}
                          >
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleUpdateQty(item.id, item.quantity - 1)}
                              className="px-2 py-1 text-xs font-semibold hover:opacity-80 disabled:opacity-40"
                              style={{
                                backgroundColor: "var(--id-surface-subtle)",
                                color: "var(--id-text)",
                              }}
                              aria-label="Kurangi jumlah"
                            >
                              -
                            </button>
                            <span
                              className="px-2.5 py-1 text-xs font-mono font-semibold min-w-[32px] text-center"
                              style={{ color: "var(--id-heading)" }}
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleUpdateQty(item.id, item.quantity + 1)}
                              className="px-2 py-1 text-xs font-semibold hover:opacity-80 disabled:opacity-40"
                              style={{
                                backgroundColor: "var(--id-surface-subtle)",
                                color: "var(--id-text)",
                              }}
                              aria-label="Tambah jumlah"
                            >
                              +
                            </button>
                          </div>

                          <span
                            className="font-mono font-semibold w-24 text-right"
                            style={{ color: "var(--id-heading)" }}
                          >
                            {formatRupiah(item.subtotal)}
                          </span>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUpdateQty(item.id, 0)}
                            className="p-1.5 rounded-md hover:opacity-80 disabled:opacity-40"
                            style={{ color: "var(--tag-red-text)" }}
                            title="Hapus item"
                            aria-label="Hapus item"
                          >
                            <TrashIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div
              className="rounded-lg border p-3.5 flex flex-col gap-2.5"
              style={{
                borderColor: "var(--id-border)",
                backgroundColor: "var(--id-surface-subtle)",
              }}
            >
              <h3 className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                Tambah Produk dari Katalog
              </h3>
              <DraftOrderProductPicker
                disabled={busy || !sessionActive}
                showQtyInput
                maxHeightClass="max-h-44"
                onAddVariant={(product, variant, qty) => void handleAddVariant(product, variant, qty)}
              />
            </div>

            <div
              className="rounded-lg border px-4 py-3 flex flex-col gap-1.5 text-xs"
              style={{
                borderColor: "var(--id-border)",
                backgroundColor: "var(--id-surface-subtle)",
              }}
            >
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--id-text-muted)" }}>Subtotal Produk</span>
                <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                  {formatRupiah(subtotal)}
                </span>
              </div>
              {discountTotal > 0 ? (
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--id-text-muted)" }}>Diskon</span>
                  <span className="font-mono font-medium" style={{ color: "var(--id-teal)" }}>
                    -{formatRupiah(discountTotal)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--id-text-muted)" }}>Ongkos Kirim</span>
                <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                  {formatRupiah(shippingTotal)}
                </span>
              </div>
              <div
                className="flex items-center justify-between pt-2 border-t text-sm font-bold"
                style={{ borderColor: "var(--id-border)", color: "var(--id-heading)" }}
              >
                <span>Total Pratinjau ({draft.currency_code})</span>
                <span className="font-mono">{formatRupiah(total)}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminModal>
  )
}
