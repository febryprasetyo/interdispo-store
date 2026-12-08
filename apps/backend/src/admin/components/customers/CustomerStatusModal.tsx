import { Label, Textarea } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type {
  AdminCustomerDetailPayload,
  CustomerAccountStatus,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { MedusaPrompt } from "../ui"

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
 * Medusa-native Prompt confirmation dialog to suspend or reactivate a customer account.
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
    <MedusaPrompt
      variant={isCurrentlySuspended ? "confirmation" : "danger"}
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) onClose()
      }}
    >
      <MedusaPrompt.Content>
        <MedusaPrompt.Header>
          <MedusaPrompt.Title>
            {isCurrentlySuspended
              ? "Aktifkan Kembali Akun Pelanggan"
              : "Nonaktifkan Akun Pelanggan"}
          </MedusaPrompt.Title>
          <MedusaPrompt.Description>
            {isCurrentlySuspended
              ? `Mengaktifkan kembali akun ${customer?.full_name ?? "pelanggan"} akan langsung memulihkan akses login dan seluruh fitur akun di Storefront.`
              : `Akun ${customer?.full_name ?? "pelanggan"} langsung diblokir dari proses login dan seluruh endpoint akun pelanggan, termasuk sesi aktif.`}
          </MedusaPrompt.Description>
        </MedusaPrompt.Header>

        <div className="px-6 pb-4">
          {isCurrentlySuspended ? (
            customer?.suspended_reason ? (
              <div className="rounded-lg border border-ui-border-base bg-ui-bg-subtle px-3.5 py-2.5">
                <p className="text-xs font-medium text-ui-fg-subtle">
                  Alasan penangguhan sebelumnya
                </p>
                <p className="mt-1 text-sm text-ui-fg-base">{customer.suspended_reason}</p>
              </div>
            ) : null
          ) : (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cust-suspend-reason" size="small" weight="plus">
                Alasan Penangguhan (opsional, untuk audit internal)
              </Label>
              <Textarea
                id="cust-suspend-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Aktivitas pesanan mencurigakan / permintaan pelanggan..."
              />
            </div>
          )}
        </div>

        <MedusaPrompt.Footer>
          <MedusaPrompt.Cancel disabled={saving}>Batal</MedusaPrompt.Cancel>
          <MedusaPrompt.Action
            disabled={saving}
            onClick={(e) => {
              e.preventDefault()
              handleSubmit()
            }}
          >
            {saving
              ? "Memproses..."
              : isCurrentlySuspended
                ? "Aktifkan Akun"
                : "Nonaktifkan Akun"}
          </MedusaPrompt.Action>
        </MedusaPrompt.Footer>
      </MedusaPrompt.Content>
    </MedusaPrompt>
  )
}
