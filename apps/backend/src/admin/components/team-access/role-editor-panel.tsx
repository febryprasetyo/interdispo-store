import { Button } from "@medusajs/ui"
import { useState } from "react"
import { AdminModal, ShieldCheck } from "../ui"
import { FormField } from "./form-field"
import { PermissionMatrix } from "./permission-matrix"
import type { PermissionKey, RbacRoleRecord } from "./types"
import type { RoleDraft } from "./use-role-editor"

export interface RoleEditorPanelProps {
  role: RbacRoleRecord | null
  isNew: boolean
  draft: RoleDraft
  onDraftChange: (draft: RoleDraft) => void
  onToggle: (key: PermissionKey, next: boolean) => void
  dirty: boolean
  saving: boolean
  canEdit: boolean
  onSave: () => void
  onCancelNew: () => void
  onDelete: (reason: string) => Promise<boolean>
}

const MUTED = { color: "var(--id-text-muted)" }

/** Right column of "Role & Hak Akses": role identity, permission matrix, audit reason and save/delete. */
export function RoleEditorPanel(props: RoleEditorPanelProps) {
  const { role, isNew, draft, onDraftChange, canEdit } = props
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteReason, setDeleteReason] = useState("")

  if (!role && !isNew) {
    return (
      <div className="rounded-xl border p-8 text-center text-sm" style={{ ...MUTED, borderColor: "var(--id-border)" }}>
        Pilih role di sebelah kiri.
      </div>
    )
  }

  const isSuperAdmin = Boolean(role?.is_super_admin)
  const isSystem = Boolean(role?.is_system)
  const locked = isSuperAdmin || !canEdit
  const reasonValid = draft.reason.trim().length >= 5

  return (
    <div
      className="rounded-xl border shadow-sm overflow-hidden"
      style={{ backgroundColor: "var(--id-surface)", borderColor: "var(--id-border)" }}
    >
      <div className="space-y-3 border-b px-5 py-4" style={{ borderColor: "var(--id-border)" }}>
        {isNew ? (
          <div className="text-base font-bold" style={{ color: "var(--id-heading)" }}>
            Role Baru
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold" style={{ color: "var(--id-heading)" }}>
              {role?.name}
            </h2>
            <span className="rounded px-1.5 py-0.5 text-[11px] font-mono" style={{ ...MUTED, backgroundColor: "var(--id-surface-subtle)" }}>
              {role?.key}
            </span>
            <span className="text-xs" style={MUTED}>
              {isSystem ? "Role sistem" : "Role kustom"} · dipakai {role?.user_count ?? 0} akun
            </span>
          </div>
        )}

        {isSuperAdmin ? (
          <div
            className="flex items-start gap-3 rounded-lg border px-4 py-3"
            style={{ backgroundColor: "var(--id-tint)", borderColor: "var(--id-border)" }}
          >
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="text-xs" style={{ color: "var(--id-text)" }}>
              <div className="font-semibold" style={{ color: "var(--id-primary)" }}>
                Super Admin memiliki akses penuh (wildcard).
              </div>
              Semua menu dan aksi sensitif, termasuk yang ditambahkan nanti, otomatis diizinkan dan tidak dapat dicabut.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <FormField
              id="role-name"
              label="Nama role"
              value={draft.name}
              disabled={!canEdit || isSystem}
              hint={isSystem ? "Nama role sistem tidak dapat diubah." : undefined}
              placeholder="Contoh: Staf Keuangan"
              onChange={(e) => onDraftChange({ ...draft, name: e.target.value })}
            />
            <FormField
              id="role-description"
              label="Deskripsi"
              value={draft.description}
              disabled={!canEdit}
              placeholder="Tugas singkat role ini"
              onChange={(e) => onDraftChange({ ...draft, description: e.target.value })}
            />
          </div>
        )}
      </div>

      <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
        <PermissionMatrix permissions={draft.permissions} onToggle={props.onToggle} locked={locked} />
      </div>

      {!locked ? (
        <div className="space-y-3 border-t px-5 py-4" style={{ borderColor: "var(--id-border)" }}>
          {!isNew && isSystem ? (
            <p className="text-xs" style={MUTED}>
              Perubahan berlaku untuk semua akun dengan role ini. Pengecualian per akun tetap diatur lewat Edit di Daftar Pengguna.
            </p>
          ) : null}
          <FormField
            id="role-reason"
            label="Alasan perubahan (wajib, untuk audit log)"
            value={draft.reason}
            placeholder={isNew ? "Contoh: role untuk tim keuangan" : "Contoh: gudang perlu melihat dashboard"}
            onChange={(e) => onDraftChange({ ...draft, reason: e.target.value })}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              {!isNew && !isSystem ? (
                <Button variant="danger" size="small" disabled={props.saving} onClick={() => setDeleteOpen(true)}>
                  Hapus Role
                </Button>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              {isNew ? (
                <Button variant="secondary" size="small" disabled={props.saving} onClick={props.onCancelNew}>
                  Batal
                </Button>
              ) : null}
              <Button
                size="small"
                isLoading={props.saving}
                disabled={!props.dirty || !reasonValid}
                onClick={props.onSave}
              >
                {isNew ? "Buat Role" : "Simpan Hak Akses"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <AdminModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        closeDisabled={props.saving}
        title="Hapus role?"
        subtitle={role?.name}
        size="md"
        footer={
          <>
            <Button variant="secondary" size="small" disabled={props.saving} onClick={() => setDeleteOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="small"
              isLoading={props.saving}
              disabled={deleteReason.trim().length < 5}
              onClick={async () => {
                if (await props.onDelete(deleteReason.trim())) {
                  setDeleteOpen(false)
                  setDeleteReason("")
                }
              }}
            >
              Hapus Role
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-[13px]" style={{ color: "var(--id-text)" }}>
            Role hanya bisa dihapus jika tidak ada akun yang memakainya. Pindahkan akun ke role lain lebih dulu.
          </p>
          <FormField
            id="role-delete-reason"
            label="Alasan (wajib, untuk audit log)"
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
          />
        </div>
      </AdminModal>
    </div>
  )
}
