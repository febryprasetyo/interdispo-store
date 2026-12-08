import { Input, Label, Textarea } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type { AdminCustomerDetailPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { MedusaPrompt } from "../ui"

export interface CustomerEraseModalProps {
  open: boolean
  customer: AdminCustomerDetailPayload | null
  saving: boolean
  onClose: () => void
  onConfirm: (payload: { confirmEmail: string; reason: string }) => Promise<void> | void
}

/**
 * Danger prompt for a UU PDP erasure request. The admin must type the customer's
 * email and give a reason or ticket number before the action is enabled.
 */
export function CustomerEraseModal({ open, customer, saving, onClose, onConfirm }: CustomerEraseModalProps) {
  const [confirmEmail, setConfirmEmail] = useState("")
  const [reason, setReason] = useState("")

  useEffect(() => {
    if (!open) return
    setConfirmEmail("")
    setReason("")
  }, [open])

  const expected = (customer?.email ?? "").trim().toLowerCase()
  const ready = Boolean(expected) && confirmEmail.trim().toLowerCase() === expected && reason.trim().length >= 5

  return (
    <MedusaPrompt
      variant="danger"
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) onClose()
      }}
    >
      <MedusaPrompt.Content>
        <MedusaPrompt.Header>
          <MedusaPrompt.Title>Hapus Data Pribadi Pelanggan</MedusaPrompt.Title>
          <MedusaPrompt.Description>
            Nama, email, nomor WhatsApp, alamat, akun login, dan video/foto retur milik{" "}
            {customer?.full_name ?? "pelanggan"} akan dianonimkan permanen. Pesanan dan faktur tetap
            disimpan tanpa identitas untuk keperluan pajak. Tindakan ini tidak dapat dibatalkan.
          </MedusaPrompt.Description>
        </MedusaPrompt.Header>

        <div className="px-6 pb-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cust-erase-email" size="small" weight="plus">
              Ketik email pelanggan untuk konfirmasi
            </Label>
            <Input
              id="cust-erase-email"
              autoComplete="off"
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              placeholder={customer?.email ?? ""}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cust-erase-reason" size="small" weight="plus">
              Alasan / nomor tiket permintaan
            </Label>
            <Textarea
              id="cust-erase-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Permintaan hapus data via WhatsApp, tiket DSR-2026-012"
            />
          </div>
        </div>

        <MedusaPrompt.Footer>
          <MedusaPrompt.Cancel disabled={saving}>Batal</MedusaPrompt.Cancel>
          <MedusaPrompt.Action
            disabled={saving || !ready}
            onClick={(e) => {
              e.preventDefault()
              if (ready) void onConfirm({ confirmEmail: confirmEmail.trim(), reason: reason.trim() })
            }}
          >
            {saving ? "Memproses..." : "Hapus Data Pribadi"}
          </MedusaPrompt.Action>
        </MedusaPrompt.Footer>
      </MedusaPrompt.Content>
    </MedusaPrompt>
  )
}
