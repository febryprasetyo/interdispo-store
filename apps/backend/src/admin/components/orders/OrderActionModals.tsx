import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { formatRupiah } from "../../lib/format"
import { AdminModal, ConfirmDeleteModal } from "../ui"
import type { RefundablePaymentTarget } from "./order-api"

export interface CancelOrderModalProps {
  open: boolean
  displayId: string
  loading: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
}

/**
 * Confirmation modal before canceling an order.
 */
export function CancelOrderModal({
  open,
  displayId,
  loading,
  onClose,
  onConfirm,
}: CancelOrderModalProps) {
  return (
    <ConfirmDeleteModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      title={`Batalkan Pesanan ${displayId}?`}
      description={
        <span>
          Pesanan <strong className="font-mono text-ui-fg-base">{displayId}</strong> akan
          dibatalkan secara permanen dan tidak dapat diproses lebih lanjut. Pastikan Anda sudah
          memverifikasi status pembayaran dan pengiriman sebelum melanjutkan.
        </span>
      }
      confirmLabel="Ya, Batalkan Pesanan"
      loadingLabel="Membatalkan..."
      cancelLabel="Kembali"
    />
  )
}

export interface RefundOrderModalProps {
  open: boolean
  displayId: string
  target: RefundablePaymentTarget | null
  loading: boolean
  onClose: () => void
  onSubmit: (payload: { paymentId: string; amount: number; note?: string }) => void | Promise<void>
}

/**
 * Modal for processing full or partial refund on a captured order payment.
 */
export function RefundOrderModal({
  open,
  displayId,
  target,
  loading,
  onClose,
  onSubmit,
}: RefundOrderModalProps) {
  const [amountInput, setAmountInput] = useState("")
  const [note, setNote] = useState("")
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (open && target) {
      setAmountInput(String(Math.round(target.maxRefundable)))
      setNote("")
      setValidationError(null)
    }
  }, [open, target])

  if (!target) return null

  const handleConfirm = () => {
    const parsed = Number(amountInput.replace(/[^0-9]/g, ""))
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setValidationError("Nominal refund harus lebih besar dari Rp 0.")
      return
    }
    if (parsed > target.maxRefundable) {
      setValidationError(
        `Nominal refund tidak boleh melebihi sisa dana tersedia (${formatRupiah(target.maxRefundable)}).`
      )
      return
    }
    setValidationError(null)
    void onSubmit({
      paymentId: target.paymentId,
      amount: parsed,
      note: note.trim() || undefined,
    })
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={loading}
      size="md"
      title={`Proses Refund • ${displayId}`}
      subtitle="Masukkan nominal pengembalian dana dan catatan operasional untuk audit."
      footer={
        <>
          <Button variant="secondary" size="small" disabled={loading} onClick={onClose}>
            Batal
          </Button>
          <Button variant="danger" size="small" disabled={loading} onClick={handleConfirm}>
            {loading ? "Memproses Refund..." : "Proses Refund"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div
          className="rounded-lg border p-3 flex flex-col gap-1.5 text-xs"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
          }}
        >
          <div className="flex items-center justify-between">
            <span style={{ color: "var(--id-text-muted)" }}>Dana Terbayar</span>
            <span className="font-mono font-semibold" style={{ color: "var(--id-text)" }}>
              {formatRupiah(target.capturedAmount)}
            </span>
          </div>
          {target.refundedAmount > 0 ? (
            <div className="flex items-center justify-between">
              <span style={{ color: "var(--id-text-muted)" }}>Sudah Direfund</span>
              <span className="font-mono font-semibold" style={{ color: "var(--id-text)" }}>
                {formatRupiah(target.refundedAmount)}
              </span>
            </div>
          ) : null}
          <div
            className="flex items-center justify-between pt-1.5 border-t"
            style={{ borderColor: "var(--id-border)" }}
          >
            <span className="font-medium" style={{ color: "var(--id-heading)" }}>
              Maksimal Refund
            </span>
            <span className="font-mono font-bold" style={{ color: "var(--id-primary)" }}>
              {formatRupiah(target.maxRefundable)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="order-refund-amount"
            className="text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Nominal Refund (IDR)
          </label>
          <input
            id="order-refund-amount"
            type="number"
            min={1}
            max={Math.round(target.maxRefundable)}
            step={1}
            value={amountInput}
            onChange={(e) => {
              setAmountInput(e.target.value)
              setValidationError(null)
            }}
            disabled={loading}
            className="w-full rounded-lg border px-3 py-2 text-sm font-mono focus:outline-none"
            style={{
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          />
          <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
            Pratinjau: {formatRupiah(Number(amountInput) || 0)}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="order-refund-note"
            className="text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Catatan / Alasan Refund (Opsional)
          </label>
          <textarea
            id="order-refund-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={loading}
            placeholder="Contoh: Pembatalan sesuai permintaan pelanggan atau penyesuaian stok."
            className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none resize-none"
            style={{
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          />
        </div>

        {validationError ? (
          <p
            className="text-xs font-medium rounded-md px-3 py-2 border"
            style={{
              backgroundColor: "var(--tag-red-bg)",
              borderColor: "var(--tag-red-border)",
              color: "var(--tag-red-text)",
            }}
          >
            {validationError}
          </p>
        ) : null}
      </div>
    </AdminModal>
  )
}
