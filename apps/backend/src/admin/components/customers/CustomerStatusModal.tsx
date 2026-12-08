import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type {
  AdminCustomerDetailPayload,
  CustomerAccountStatus,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { AdminModal } from "../ui"

export interface CustomerStatusModalProps {
  open: boolean
  customer: AdminCustomerDetailPayload | null
  saving: boolean
  onClose: () => void
  onConfirm: (
    nextStatus: CustomerAccountStatus,
    suspendedReason: string | null
  ) => Promise<void> | void
}

/**
 * Confirmation modal to suspend or reactivate a customer account with optional reason.
 */
export function CustomerStatusModal({
  open,
  customer,
  saving,
  onClose,
  onConfirm,
}: CustomerStatusModalProps) {
  const [reason, setReason] = useState("")
  const isCurrentlySuspended = customer?.account_status === "suspended"
  const nextStatus: CustomerAccountStatus = isCurrentlySuspended ? "active" : "suspended"

  useEffect(() => {
    if (!open || !customer) return
    setReason(customer.suspended_reason ?? "")
  }, [open, customer])

  const handleSubmit = () => {
    void onConfirm(nextStatus, nextStatus === "suspended" ? reason.trim() || null : null)
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      title={
        isCurrentlySuspended
          ? "Aktifkan Kembali Akun Pelanggan"
          : "Nonaktifkan Akun Pelanggan"
      }
      subtitle={customer ? `${customer.full_name} (${customer.email || customer.id})` : undefined}
      size="md"
      closeDisabled={saving}
      footer={
        <>
          <Button variant="secondary" size="small" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button
            variant={isCurrentlySuspended ? "primary" : "danger"}
            size="small"
            onClick={handleSubmit}
            disabled={saving}
          >
            {saving
              ? "Memproses..."
              : isCurrentlySuspended
                ? "Aktifkan Akun"
                : "Nonaktifkan Akun"}
          </Button>
        </>
      }
    >
      {isCurrentlySuspended ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-6 text-ui-fg-subtle">
            Mengaktifkan kembali akun ini akan langsung memulihkan akses login dan seluruh fitur
            akun pelanggan di Storefront.
          </p>
          {customer?.suspended_reason ? (
            <div className="rounded-lg border border-ui-border-base bg-ui-bg-subtle px-3.5 py-2.5">
              <p className="text-xs font-medium text-ui-fg-subtle">Alasan penangguhan sebelumnya</p>
              <p className="mt-1 text-sm text-ui-fg-base">{customer.suspended_reason}</p>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-6 text-ui-fg-subtle">
            Akun yang dinonaktifkan langsung diblokir dari proses login dan seluruh endpoint akun
            pelanggan, termasuk sesi yang sedang aktif.
          </p>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ui-fg-subtle">
              Alasan Penangguhan (opsional, untuk audit internal)
            </span>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Aktivitas pesanan mencurigakan / permintaan pelanggan..."
              className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-2 text-sm text-ui-fg-base placeholder:text-ui-fg-muted focus:border-ui-border-interactive focus:outline-none"
            />
          </label>
        </div>
      )}
    </AdminModal>
  )
}
