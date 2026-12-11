import { Button } from "@medusajs/ui"
import { FormEvent, useEffect, useState } from "react"
import { AdminModal } from "../ui"
import { FormField } from "./form-field"
import { ROLE_OPTIONS, type InterdispoRole } from "./types"
import type { CreateStaffInput } from "./use-staff-accounts"

export interface CreateStaffModalProps {
  open: boolean
  busy: boolean
  onClose: () => void
  onSubmit: (input: CreateStaffInput) => Promise<boolean>
}

const EMPTY_FORM: CreateStaffInput = {
  email: "",
  first_name: "",
  last_name: "",
  role: "admin_cs",
}

/** Super Admin form to create a staff account; the backend issues the temporary password and activation email. */
export function CreateStaffModal({ open, busy, onClose, onSubmit }: CreateStaffModalProps) {
  const [form, setForm] = useState<CreateStaffInput>(EMPTY_FORM)

  useEffect(() => {
    if (open) setForm(EMPTY_FORM)
  }, [open])

  const update = <K extends keyof CreateStaffInput>(key: K, value: CreateStaffInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const ok = await onSubmit({
      ...form,
      email: form.email.trim(),
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
    })
    if (ok) onClose()
  }

  const selectedRole = ROLE_OPTIONS.find((opt) => opt.value === form.role)

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={busy}
      title="Tambah Akun Staf"
      subtitle="Sistem membuat kata sandi sementara dan mengirim email aktivasi ke staf."
      size="lg"
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <FormField
          id="create-staff-email"
          label="Email perusahaan"
          type="email"
          required
          autoComplete="off"
          value={form.email}
          onChange={(e) => update("email", e.target.value)}
          placeholder="nama@interdispo.co.id"
          hint="Dipakai untuk login dan menerima tautan aktivasi."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField
            id="create-staff-first-name"
            label="Nama depan"
            required
            value={form.first_name}
            onChange={(e) => update("first_name", e.target.value)}
          />
          <FormField
            id="create-staff-last-name"
            label="Nama belakang (opsional)"
            value={form.last_name}
            onChange={(e) => update("last_name", e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor="create-staff-role"
            className="block text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Peran awal
          </label>
          <select
            id="create-staff-role"
            value={form.role}
            onChange={(e) => update("role", e.target.value as InterdispoRole)}
            className="w-full h-9 px-3 rounded-lg border text-[13px] outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            {ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {selectedRole ? (
            <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
              {selectedRole.summary} Hak akses detail bisa diatur setelah akun dibuat.
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" size="small" disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" size="small" isLoading={busy}>
            Buat Akun & Kirim Aktivasi
          </Button>
        </div>
      </form>
    </AdminModal>
  )
}
