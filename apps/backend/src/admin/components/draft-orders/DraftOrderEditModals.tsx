import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { formatRupiah } from "../../lib/format"
import { AdminModal, ConfirmDeleteModal } from "../ui"
import {
  createEmptyAddressState,
  DraftOrderAddressFields,
  toDraftOrderAddressPayload,
  type DraftAddressFormState,
} from "./DraftOrderAddressFields"
import { updateDraftOrderApi } from "./draft-order-api"
import type { DraftOrderRecord } from "./types"

export { EditDraftItemsModal, type EditDraftItemsModalProps } from "./DraftOrderItemEditModal"

export interface EditDraftInfoModalProps {
  open: boolean
  draft: DraftOrderRecord
  onClose: () => void
  onSaved: (updated: DraftOrderRecord) => void | Promise<void>
}

/**
 * Modal for editing draft order email, shipping address, billing address, and notes.
 */
export function EditDraftInfoModal({
  open,
  draft,
  onClose,
  onSaved,
}: EditDraftInfoModalProps) {
  const [email, setEmail] = useState("")
  const [note, setNote] = useState("")
  const [shippingAddress, setShippingAddress] = useState<DraftAddressFormState>(() =>
    createEmptyAddressState(draft.shipping_address)
  )
  const [sameBilling, setSameBilling] = useState(true)
  const [billingAddress, setBillingAddress] = useState<DraftAddressFormState>(() =>
    createEmptyAddressState(draft.billing_address)
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setEmail(draft.email ?? "")
    setNote(draft.note ?? "")
    setShippingAddress(createEmptyAddressState(draft.shipping_address))
    const hasDistinctBilling =
      Boolean(draft.billing_address) &&
      JSON.stringify(draft.billing_address) !== JSON.stringify(draft.shipping_address)
    setSameBilling(!hasDistinctBilling)
    setBillingAddress(createEmptyAddressState(draft.billing_address ?? draft.shipping_address))
    setError(null)
  }, [open, draft])

  const handleSave = async () => {
    const trimmedEmail = email.trim()
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Format alamat email tidak valid.")
      return
    }

    setSaving(true)
    setError(null)
    try {
      const shippingPayload = toDraftOrderAddressPayload(shippingAddress)
      const billingPayload = sameBilling
        ? shippingPayload
        : toDraftOrderAddressPayload(billingAddress)

      const updated = await updateDraftOrderApi(draft.id, {
        email: trimmedEmail || undefined,
        shipping_address: shippingPayload,
        billing_address: billingPayload,
        metadata: {
          ...(draft.metadata ?? {}),
          note: note.trim(),
        },
      })
      await onSaved(updated)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui informasi draf pesanan.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="2xl"
      title={`Edit Informasi Draf • ${draft.displayId}`}
      subtitle="Perbarui email pelanggan, alamat pengiriman, alamat tagihan, atau catatan draf."
      footer={
        <>
          <Button variant="secondary" size="small" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" size="small" disabled={saving} onClick={() => void handleSave()}>
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </>
      }
    >
      <div className="max-h-[68vh] overflow-y-auto pr-1 flex flex-col gap-5">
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

        <div className="flex flex-col gap-1.5">
          <label htmlFor="edit-draft-email" className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
            Email Pelanggan
          </label>
          <input
            id="edit-draft-email"
            type="email"
            value={email}
            disabled={saving}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="pelanggan@klinik.id"
            className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
            style={{
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          />
        </div>

        <div className="flex flex-col gap-2.5 pt-3 border-t" style={{ borderColor: "var(--id-border)" }}>
          <h3 className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
            Alamat Pengiriman
          </h3>
          <DraftOrderAddressFields
            prefix="edit-shipping"
            value={shippingAddress}
            disabled={saving}
            onChange={setShippingAddress}
          />
        </div>

        <div className="flex flex-col gap-2.5 pt-3 border-t" style={{ borderColor: "var(--id-border)" }}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
              Alamat Tagihan
            </h3>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sameBilling}
                disabled={saving}
                onChange={(e) => setSameBilling(e.target.checked)}
                className="rounded accent-[#014ea2]"
              />
              <span style={{ color: "var(--id-text-muted)" }}>Sama dengan alamat pengiriman</span>
            </label>
          </div>
          {!sameBilling ? (
            <DraftOrderAddressFields
              prefix="edit-billing"
              value={billingAddress}
              disabled={saving}
              onChange={setBillingAddress}
            />
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 pt-3 border-t" style={{ borderColor: "var(--id-border)" }}>
          <label htmlFor="edit-draft-note" className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
            Catatan Draf
          </label>
          <textarea
            id="edit-draft-note"
            rows={3}
            value={note}
            disabled={saving}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan operasional, instruksi pengiriman, atau referensi penawaran..."
            className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none resize-none"
            style={{
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          />
        </div>
      </div>
    </AdminModal>
  )
}

export interface ConvertDraftOrderModalProps {
  open: boolean
  draft: DraftOrderRecord | null
  loading: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
}

/**
 * Confirmation modal before converting a draft order into an active order.
 */
export function ConvertDraftOrderModal({
  open,
  draft,
  loading,
  onClose,
  onConfirm,
}: ConvertDraftOrderModalProps) {
  if (!draft) return null
  const totalUnits = draft.items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={loading}
      size="md"
      title={`Konversi Draf ${draft.displayId} ke Pesanan?`}
      subtitle="Draf ini akan diubah menjadi pesanan aktif dan dialihkan ke halaman detail pesanan."
      footer={
        <>
          <Button variant="secondary" size="small" disabled={loading} onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" size="small" disabled={loading} onClick={() => void onConfirm()}>
            {loading ? "Mengonversi..." : "Ya, Konversi ke Pesanan"}
          </Button>
        </>
      }
    >
      <div
        className="rounded-lg border p-3.5 flex flex-col gap-2 text-xs"
        style={{
          borderColor: "var(--id-border)",
          backgroundColor: "var(--id-surface-subtle)",
        }}
      >
        <div className="flex items-center justify-between">
          <span style={{ color: "var(--id-text-muted)" }}>Pelanggan / Email</span>
          <span className="font-semibold" style={{ color: "var(--id-heading)" }}>
            {draft.email || "Pelanggan Tamu"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span style={{ color: "var(--id-text-muted)" }}>Jumlah Item</span>
          <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
            {draft.items.length} produk ({totalUnits} unit)
          </span>
        </div>
        <div
          className="flex items-center justify-between pt-2 border-t text-sm font-bold"
          style={{ borderColor: "var(--id-border)", color: "var(--id-heading)" }}
        >
          <span>Total Pesanan ({draft.currency_code})</span>
          <span className="font-mono">{formatRupiah(draft.total)}</span>
        </div>
      </div>
    </AdminModal>
  )
}

export interface DeleteDraftOrderModalProps {
  open: boolean
  displayId: string
  loading: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
}

/**
 * Confirmation modal before permanently deleting a draft order.
 */
export function DeleteDraftOrderModal({
  open,
  displayId,
  loading,
  onClose,
  onConfirm,
}: DeleteDraftOrderModalProps) {
  return (
    <ConfirmDeleteModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      title={`Hapus Draf Pesanan ${displayId}?`}
      description={
        <span>
          Draf pesanan <strong className="font-mono text-ui-fg-base">{displayId}</strong> akan
          dihapus secara permanen dari sistem dan tidak dapat dikembalikan.
        </span>
      }
      confirmLabel="Ya, Hapus Draf"
      loadingLabel="Menghapus..."
      cancelLabel="Batal"
    />
  )
}
