import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { AdminModal } from "../ui"
import { FormField } from "./form-field"
import type { RbacUserRecord } from "./types"

export type AccountDialogKind = "reset" | "status" | "delete"

export interface AccountActionDialogsProps {
  target: { user: RbacUserRecord; kind: AccountDialogKind } | null
  busy: boolean
  onClose: () => void
  onResetPassword: (user: RbacUserRecord) => Promise<boolean>
  onSetActive: (user: RbacUserRecord, active: boolean, reason: string) => Promise<boolean>
  onDelete: (user: RbacUserRecord, reason: string) => Promise<boolean>
}

const TEXT_STYLE = { color: "var(--id-text)" }

/** Confirmation dialogs for the staff table row actions: reset password, enable/disable, delete. */
export function AccountActionDialogs({
  target,
  busy,
  onClose,
  onResetPassword,
  onSetActive,
  onDelete,
}: AccountActionDialogsProps) {
  const [reason, setReason] = useState("")
  useEffect(() => setReason(""), [target?.user.id, target?.kind])

  if (!target) return null
  const { user, kind } = target
  const isDisabled = user.account.status === "disabled"
  const isPending = user.account.status === "pending_activation"
  const reasonValid = reason.trim().length >= 5

  const confirm = async () => {
    const ok =
      kind === "reset"
        ? await onResetPassword(user)
        : kind === "status"
          ? await onSetActive(user, isDisabled, reason.trim())
          : await onDelete(user, reason.trim())
    if (ok) onClose()
  }

  const title =
    kind === "reset"
      ? isPending
        ? "Kirim ulang aktivasi?"
        : "Reset kata sandi staf?"
      : kind === "status"
        ? isDisabled
          ? "Aktifkan kembali akun?"
          : "Nonaktifkan akun staf?"
        : "Hapus akun staf?"
  const confirmLabel =
    kind === "reset" ? "Buat Kata Sandi Sementara" : kind === "status" ? (isDisabled ? "Aktifkan" : "Nonaktifkan") : "Hapus Akun"
  const danger = kind === "delete" || (kind === "status" && !isDisabled)

  return (
    <AdminModal
      open
      onClose={onClose}
      closeDisabled={busy}
      title={title}
      subtitle={user.email}
      size="md"
      footer={
        <>
          <Button variant="secondary" size="small" disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            size="small"
            isLoading={busy}
            disabled={kind !== "reset" && !reasonValid}
            onClick={() => void confirm()}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {kind === "reset" ? (
          <p className="text-[13px]" style={TEXT_STYLE}>
            Kata sandi lama langsung tidak berlaku. Sistem membuat kata sandi sementara baru dan mengirim tautan
            (berlaku 24 jam) ke email staf. Staf tidak bisa login sampai membuat kata sandi baru.
          </p>
        ) : null}
        {kind === "status" ? (
          <p className="text-[13px]" style={TEXT_STYLE}>
            {isDisabled
              ? "Staf dapat login kembali dengan kata sandi terakhirnya. Jika akun belum pernah diaktivasi, kirim ulang aktivasi setelah ini."
              : "Staf tidak bisa login dan sesi yang sedang berjalan langsung ditolak. Data dan riwayat audit tetap tersimpan."}
          </p>
        ) : null}
        {kind === "delete" ? (
          <p className="text-[13px]" style={TEXT_STYLE}>
            Akun dihapus dari daftar staf dan tidak bisa login lagi. Tindakan ini tidak dapat dibatalkan, tetapi
            riwayat audit tetap tersimpan dan email ini bisa didaftarkan ulang nanti. Jika staf hanya cuti atau
            berhenti sementara, gunakan Nonaktifkan.
          </p>
        ) : null}
        {kind !== "reset" ? (
          <FormField
            id="account-action-reason"
            label="Alasan (wajib, untuk audit log)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              kind === "delete"
                ? "Contoh: akun duplikat / salah input"
                : isDisabled
                  ? "Contoh: kembali bertugas"
                  : "Contoh: staf resign per 1 Desember"
            }
          />
        ) : null}
      </div>
    </AdminModal>
  )
}
