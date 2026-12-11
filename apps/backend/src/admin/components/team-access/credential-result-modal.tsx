import { Button } from "@medusajs/ui"
import { useState } from "react"
import { formatDateId } from "../../lib/format"
import { AdminFeedbackBanner, AdminModal } from "../ui"
import type { CredentialResult } from "./use-staff-accounts"

export interface CredentialResultModalProps {
  result: CredentialResult | null
  onClose: () => void
}

function CopyRow({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="space-y-1">
      <div className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
        {label}
      </div>
      <div className="flex items-stretch gap-2">
        <div
          className={`flex-1 min-w-0 rounded-lg border px-3 py-2 text-[13px] break-all ${mono ? "font-mono" : ""}`}
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          {value}
        </div>
        <Button type="button" variant="secondary" size="small" onClick={() => void copy()}>
          {copied ? "Tersalin" : "Salin"}
        </Button>
      </div>
    </div>
  )
}

/** Shows the activation/reset link after creating or resetting a staff account (no password is ever shown). */
export function CredentialResultModal({ result, onClose }: CredentialResultModalProps) {
  if (!result) return null
  const isReset = result.kind === "reset"

  return (
    <AdminModal
      open
      onClose={onClose}
      title={isReset ? "Kata Sandi Direset" : "Akun Staf Dibuat"}
      subtitle={result.user.email}
      size="xl"
      footer={
        <Button type="button" size="small" onClick={onClose}>
          Selesai
        </Button>
      }
    >
      <div className="space-y-4">
        {result.email_sent ? (
          <AdminFeedbackBanner
            type="success"
            message={`Email ${isReset ? "reset kata sandi" : "aktivasi"} terkirim ke ${result.user.email}.`}
          />
        ) : (
          <AdminFeedbackBanner
            type="error"
            message={`Email gagal dikirim${result.email_error ? ` (${result.email_error})` : ""}. Bagikan tautan aktivasi di bawah secara manual.`}
          />
        )}

        <CopyRow label={isReset ? "Tautan atur ulang kata sandi" : "Tautan aktivasi"} value={result.activation_url} />

        <div
          className="rounded-lg border px-3.5 py-3 text-xs space-y-1.5"
          style={{
            backgroundColor: "var(--id-warning-soft)",
            borderColor: "var(--id-warning-border)",
            color: "var(--id-text)",
          }}
        >
          <p className="font-semibold" style={{ color: "var(--id-heading)" }}>
            Staf membuat kata sandinya sendiri melalui tautan ini.
          </p>
          <p>
            Tautan sudah dikirim ke email staf. Salin dan bagikan manual (misalnya lewat WhatsApp) hanya jika email
            tidak masuk; perlakukan tautan seperti kata sandi karena siapa pun yang memegangnya dapat mengaktifkan akun.
            {isReset ? " Kata sandi lama staf sudah tidak berlaku." : ""}
          </p>
          <p>
            Tautan berlaku hingga{" "}
            {formatDateId(result.activation_expires_at, {
              day: "numeric",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
            , hanya bisa dipakai sekali. Akun tidak dapat dipakai login sebelum kata sandi dibuat.
          </p>
        </div>
      </div>
    </AdminModal>
  )
}
