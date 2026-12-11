import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { formatDateId } from "../../lib/format"
import { AdminModal, AdminStatusBadge } from "../ui"
import { FormField } from "./form-field"
import { ACCOUNT_STATUS_META, type RbacUserRecord } from "./types"

export interface AccountStatusCardProps {
  user: RbacUserRecord
  currentUserId?: string
  actorIsSuperAdmin: boolean
  busy: boolean
  onResetPassword: (user: RbacUserRecord) => Promise<boolean>
  onSetActive: (user: RbacUserRecord, active: boolean, reason: string) => Promise<boolean>
}

const DATE_TIME: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10.5px] font-mono uppercase tracking-wider" style={{ color: "var(--id-text-muted)" }}>
        {label}
      </div>
      <div className="text-xs font-medium mt-0.5" style={{ color: "var(--id-text)" }}>
        {value}
      </div>
    </div>
  )
}

/** Account lifecycle panel for the selected staff: status, activation info, reset password, enable/disable. */
export function AccountStatusCard({
  user,
  currentUserId,
  actorIsSuperAdmin,
  busy,
  onResetPassword,
  onSetActive,
}: AccountStatusCardProps) {
  const [dialog, setDialog] = useState<"reset" | "status" | null>(null)
  const [reason, setReason] = useState("")
  const account = user.account
  const meta = ACCOUNT_STATUS_META[account.status]
  const isSelf = user.id === currentUserId
  const isDisabled = account.status === "disabled"

  useEffect(() => {
    setDialog(null)
    setReason("")
  }, [user.id])

  const closeDialog = () => {
    setDialog(null)
    setReason("")
  }

  const confirmStatus = async () => {
    if (await onSetActive(user, isDisabled, reason.trim())) closeDialog()
  }

  const confirmReset = async () => {
    if (await onResetPassword(user)) closeDialog()
  }

  return (
    <div
      className="rounded-xl border p-4 shadow-sm space-y-3"
      style={{ backgroundColor: "var(--id-surface)", borderColor: "var(--id-border)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold uppercase tracking-wider" style={{ color: "var(--id-text-muted)" }}>
            Status Akun
          </span>
          <AdminStatusBadge tone={meta.tone} label={meta.label} />
        </div>
        {actorIsSuperAdmin && !isSelf ? (
          <div className="flex items-center gap-2">
            {!isDisabled ? (
              <Button variant="secondary" size="small" disabled={busy} onClick={() => setDialog("reset")}>
                {account.status === "pending_activation" ? "Kirim Ulang Aktivasi" : "Reset Kata Sandi"}
              </Button>
            ) : null}
            <Button
              variant={isDisabled ? "primary" : "danger"}
              size="small"
              disabled={busy}
              onClick={() => setDialog("status")}
            >
              {isDisabled ? "Aktifkan Akun" : "Nonaktifkan Akun"}
            </Button>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <InfoItem label="Dibuat" value={formatDateId(account.created_at, DATE_TIME)} />
        <InfoItem label="Diaktivasi" value={formatDateId(account.activated_at, DATE_TIME)} />
        <InfoItem label="Ganti sandi" value={formatDateId(account.password_changed_at, DATE_TIME)} />
        <InfoItem
          label="Dinonaktifkan"
          value={isDisabled ? formatDateId(account.disabled_at, DATE_TIME) : "—"}
        />
      </div>

      {isDisabled && account.disabled_reason ? (
        <p className="text-xs" style={{ color: "var(--id-danger)" }}>
          Alasan dinonaktifkan: {account.disabled_reason}
        </p>
      ) : null}
      {account.status === "pending_activation" ? (
        <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
          Staf belum membuat kata sandi sendiri. Jika tautan aktivasi hilang atau kedaluwarsa, gunakan Kirim Ulang Aktivasi.
        </p>
      ) : null}
      {isSelf ? (
        <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
          Ini akun Anda. Ganti kata sandi melalui menu Profil.
        </p>
      ) : null}

      <AdminModal
        open={dialog === "reset"}
        onClose={closeDialog}
        closeDisabled={busy}
        title="Reset kata sandi staf?"
        subtitle={user.email}
        size="md"
        footer={
          <>
            <Button variant="secondary" size="small" disabled={busy} onClick={closeDialog}>
              Batal
            </Button>
            <Button size="small" isLoading={busy} onClick={() => void confirmReset()}>
              Buat Kata Sandi Sementara
            </Button>
          </>
        }
      >
        <p className="text-[13px]" style={{ color: "var(--id-text)" }}>
          Kata sandi lama langsung tidak berlaku. Sistem membuat kata sandi sementara baru dan mengirim tautan
          (berlaku 24 jam) ke email staf. Staf tidak bisa login sampai membuat kata sandi baru.
        </p>
      </AdminModal>

      <AdminModal
        open={dialog === "status"}
        onClose={closeDialog}
        closeDisabled={busy}
        title={isDisabled ? "Aktifkan kembali akun?" : "Nonaktifkan akun staf?"}
        subtitle={user.email}
        size="md"
        footer={
          <>
            <Button variant="secondary" size="small" disabled={busy} onClick={closeDialog}>
              Batal
            </Button>
            <Button
              variant={isDisabled ? "primary" : "danger"}
              size="small"
              isLoading={busy}
              disabled={reason.trim().length < 5}
              onClick={() => void confirmStatus()}
            >
              {isDisabled ? "Aktifkan" : "Nonaktifkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-[13px]" style={{ color: "var(--id-text)" }}>
            {isDisabled
              ? "Staf dapat login kembali dengan kata sandi terakhirnya. Jika akun belum pernah diaktivasi, kirim ulang aktivasi setelah ini."
              : "Staf tidak bisa login dan sesi yang sedang berjalan langsung ditolak. Data dan riwayat audit tetap tersimpan."}
          </p>
          <FormField
            id="account-status-reason"
            label="Alasan (wajib, untuk audit log)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={isDisabled ? "Contoh: kembali bertugas" : "Contoh: staf resign per 1 Desember"}
          />
        </div>
      </AdminModal>
    </div>
  )
}
